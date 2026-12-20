// Atualiza o README (período da faculdade) e gera os SVGs em pixel art.
//   node scripts/update.mjs                    -> usa a API do GitHub (precisa de GH_TOKEN)
//   node scripts/update.mjs --mock --out=DIR   -> dados fictícios, só para pré-visualizar
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { headerSvg, activitySvg, statsSvg, C } from './cards.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOGIN = process.env.GH_LOGIN || 'ViniciusEckert';
const TOKEN = process.env.GH_TOKEN;
const MOCK = process.argv.includes('--mock');
const outArg = process.argv.find((a) => a.startsWith('--out='));
const OUT = outArg ? outArg.slice(6) : path.join(ROOT, 'dist');

// ---- curso: Engenharia de Software (Unisenai) ----------------------------
// Janeiro de 2027 começa o 3º período; a cada agosto avança mais um.
// Se o calendário da faculdade mudar, ajuste só estas constantes.
const BASE_YEAR = 2027;
const BASE_PERIOD = 3;
const TOTAL_PERIODS = 8;
const AUGUST = 8;

function partsSP(date = new Date()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' })
      .formatToParts(date).map((x) => [x.type, x.value]),
  );
  return { y: +p.year, m: +p.month, iso: `${p.year}-${p.month}-${p.day}` };
}

export function periodoAtual(date = new Date()) {
  const { y, m } = partsSP(date);
  const idx = (y - BASE_YEAR) * 2 + (m >= AUGUST ? 1 : 0);
  return Math.min(TOTAL_PERIODS, Math.max(1, BASE_PERIOD + idx));
}

// ---- dados do GitHub -----------------------------------------------------
const QUERY = `query($login:String!){ user(login:$login){
  contributionsCollection{ totalCommitContributions
    contributionCalendar{ totalContributions weeks{ contributionDays{ date contributionCount } } } }
  pullRequests{ totalCount } issues{ totalCount }
  repositories(ownerAffiliations:OWNER, isFork:false, first:100){ nodes{ stargazerCount
    languages(first:10, orderBy:{field:SIZE, direction:DESC}){ edges{ size node{ name color } } } } }
} }`;

async function fetchData() {
  if (!TOKEN) throw new Error('GH_TOKEN ausente: defina o token ou use --mock');
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `bearer ${TOKEN}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-readme' },
    body: JSON.stringify({ query: QUERY, variables: { login: LOGIN } }),
  });
  const json = await res.json();
  if (!res.ok || json.errors || !json.data?.user) throw new Error('Falha na API: ' + JSON.stringify(json.errors || json).slice(0, 400));
  const u = json.data.user;

  const today = partsSP().iso;
  const weeks = u.contributionsCollection.contributionCalendar.weeks
    .map((w) => w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount })).filter((d) => d.date <= today))
    .filter((w) => w.length);

  const sizes = {};
  let stars = 0;
  for (const r of u.repositories.nodes) {
    stars += r.stargazerCount;
    for (const e of r.languages.edges) {
      sizes[e.node.name] ??= { size: 0, color: e.node.color };
      sizes[e.node.name].size += e.size;
    }
  }
  const totalSize = Object.values(sizes).reduce((a, v) => a + v.size, 0) || 1;
  const langs = Object.entries(sizes)
    .map(([name, v]) => ({ name, pct: (v.size / totalSize) * 100, color: v.color || C.cyan }))
    .sort((a, b) => b.pct - a.pct);

  return {
    weeks,
    total: u.contributionsCollection.contributionCalendar.totalContributions,
    commits: u.contributionsCollection.totalCommitContributions,
    prs: u.pullRequests.totalCount,
    issues: u.issues.totalCount,
    stars,
    langs,
  };
}

function mockData() {
  const weeks = [];
  const start = new Date(Date.UTC(2025, 11, 21)); // domingo
  let seed = 11;
  const r = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
  for (let w = 0; w < 52; w++) {
    const week = [];
    for (let d = 0; d < 7; d++) {
      const dt = new Date(start.getTime() + (w * 7 + d) * 86400000);
      if (dt > new Date(Date.UTC(2026, 11, 20))) continue;
      const v = r();
      week.push({ date: dt.toISOString().slice(0, 10), count: v < 0.45 ? 0 : v < 0.75 ? 1 + Math.floor(r() * 3) : 3 + Math.floor(r() * 9) });
    }
    if (week.length) weeks.push(week);
  }
  return {
    weeks, total: weeks.flat().reduce((a, d) => a + d.count, 0), commits: 131, prs: 2, issues: 0, stars: 1,
    langs: [
      { name: 'TypeScript', pct: 71.3, color: '#3178c6' }, { name: 'JavaScript', pct: 20.6, color: '#f1e05a' },
      { name: 'CSS', pct: 2.1, color: '#663399' }, { name: 'Python', pct: 1.5, color: '#3572A5' }, { name: 'HTML', pct: 0.5, color: '#e34c26' },
    ],
  };
}

export function streaks(days) {
  let longest = 0, run = 0;
  for (const d of days) {
    if (d.count > 0) { run++; longest = Math.max(longest, run); } else run = 0;
  }
  let i = days.length - 1;
  if (i >= 0 && days[i].count === 0) i--; // hoje ainda sem commit não quebra o streak
  let current = 0;
  while (i >= 0 && days[i].count > 0) { current++; i--; }
  return { current, longest };
}

// ---- main ----------------------------------------------------------------
async function main() {
  const periodo = periodoAtual();
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'pixel-header.svg'), headerSvg({ periodo, total: TOTAL_PERIODS }));

  const data = MOCK ? mockData() : await fetchData();
  const { current, longest } = streaks(data.weeks.flat());
  fs.writeFileSync(path.join(OUT, 'pixel-activity.svg'), activitySvg({ weeks: data.weeks, total: data.total, current, longest }));
  fs.writeFileSync(path.join(OUT, 'pixel-stats.svg'), statsSvg(data));

  if (!MOCK) {
    const readme = path.join(ROOT, 'README.md');
    const src = fs.readFileSync(readme, 'utf8');
    const re = /(<!--PERIODO_START-->)[\s\S]*?(<!--PERIODO_END-->)/;
    if (!re.test(src)) console.warn('Marcadores PERIODO_START/END não encontrados no README.');
    else fs.writeFileSync(readme, src.replace(re, `$1${periodo}/${TOTAL_PERIODS}$2`));
  }
  console.log(`OK - periodo ${periodo}/${TOTAL_PERIODS}, streak atual ${current}, maior ${longest}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}
