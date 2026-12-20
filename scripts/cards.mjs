import { text, rect, svg, rng } from './pixel.mjs';

export const C = {
  bg: '#1c1917',
  bg2: '#292524',
  line: '#44403c',
  cyan: '#0891b2',
  cyanL: '#22d3ee',
  white: '#ffffff',
  gray: '#a8a29e',
};

// níveis do gráfico de contribuições (0 = sem atividade)
const LEVELS = ['#292524', '#155e75', '#0e7490', '#06b6d4', '#67e8f9'];

// fundo pixelado estático: quadradinhos esparsos, sempre iguais
function background(W, H, seed) {
  const rand = rng(seed);
  let b = rect(0, 0, W, H, C.bg);
  const n = Math.round((W * H) / 700);
  for (let i = 0; i < n; i++) {
    const x = Math.floor(rand() * (W / 4)) * 4;
    const y = Math.floor(rand() * (H / 4)) * 4;
    const r = rand();
    b += rect(x, y, 4, 4, r < 0.75 ? C.bg2 : r < 0.93 ? C.line : C.cyan);
  }
  return b;
}

// ---------------------------------------------------------------- HEADER
export function headerSvg() {
  const W = 720, H = 150;
  let b = background(W, H, 7);
  b += text('VINICIUS ECKERT', W / 2 + 4, 34, 8, C.cyan, 'middle');
  b += text('VINICIUS ECKERT', W / 2, 30, 8, C.white, 'middle');
  b += text('BACK-END DEV', W / 2, 98, 3, C.cyanL, 'middle');
  return svg(W, H, b, 'Vinicius Eckert - Back-end Dev');
}

// ----------------------------------------------- GRÁFICO DE CONTRIBUIÇÕES
// Mesmo formato do gráfico do GitHub: 53 semanas x 7 dias, meses em cima,
// dias da semana na lateral e legenda embaixo, só que desenhado em pixel art.
const MESES = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];

export function contributionsSvg({ weeks, total }) {
  const W = 720, H = 190;
  let b = rect(0, 0, W, H, C.bg);

  b += text(`${total} CONTRIBUICOES NO ULTIMO ANO`, 24, 20, 3, C.white);

  const shown = weeks.slice(-53);
  const cell = 9, pitch = 12;
  const x0 = 60, y0 = 72;
  const all = shown.flat().map((d) => d.count);
  const max = Math.max(1, ...all);
  const level = (n) => (n === 0 ? 0 : Math.min(4, Math.ceil((n / max) * 4)));

  // dias da semana (seg, qua, sex), como no GitHub
  [['SEG', 1], ['QUA', 3], ['SEX', 5]].forEach(([label, row]) => {
    b += text(label, 24, y0 + row * pitch - 1, 2, C.gray);
  });

  let prevMonth = -1, lastLabelX = -99;
  shown.forEach((week, i) => {
    const x = x0 + i * pitch;
    const m = new Date(week[0].date + 'T00:00:00Z').getUTCMonth();
    if (m !== prevMonth && x - lastLabelX >= 30) {
      b += text(MESES[m], x, 54, 2, C.gray);
      lastLabelX = x;
    }
    prevMonth = m;
    for (const d of week) {
      const row = new Date(d.date + 'T00:00:00Z').getUTCDay();
      b += rect(x, y0 + row * pitch, cell, cell, LEVELS[level(d.count)]);
    }
  });

  // legenda
  const lx = x0 + shown.length * pitch - 3;
  const sqX = lx - 30 - 8 - 56;
  const ly = y0 + 7 * pitch + 10;
  b += text('MAIS', lx, ly, 2, C.gray, 'end');
  LEVELS.forEach((c, i) => { b += rect(sqX + i * 12, ly, 8, 8, c); });
  b += text('MENOS', sqX - 8, ly, 2, C.gray, 'end');

  return svg(W, H, b, `${total} contribuicoes no ultimo ano`);
}

// ------------------------------------------------------------------ STATS
export function statsSvg({ stars, commits, prs, issues, langs }) {
  const W = 720, H = 200;
  let b = rect(0, 0, W, H, C.bg);

  b += text('ESTATISTICAS', 24, 20, 3, C.cyanL);
  b += rect(360, 20, 2, H - 40, C.bg2);
  b += text('LINGUAGENS', 384, 20, 3, C.cyanL);

  [['STARS', stars], ['COMMITS NO ANO', commits], ['PULL REQUESTS', prs], ['ISSUES', issues]].forEach(([label, n], i) => {
    const y = 62 + i * 32;
    b += text(label, 24, y + 4, 2, C.gray);
    b += text(n, 336, y, 3, C.white, 'end');
  });

  const blocks = 16;
  langs.slice(0, 5).forEach((l, i) => {
    const y = 62 + i * 26;
    b += text(l.name, 384, y, 2, C.white);
    const filled = l.pct > 0 ? Math.max(1, Math.round((l.pct / 100) * blocks)) : 0;
    for (let k = 0; k < blocks; k++) {
      b += rect(484 + k * 10, y, 8, 10, k < filled ? l.color || C.cyan : C.bg2);
    }
    b += text(`${l.pct.toFixed(1)}%`, W - 24, y, 2, C.gray, 'end');
  });

  return svg(W, H, b, 'Estatisticas do GitHub e linguagens mais usadas');
}
