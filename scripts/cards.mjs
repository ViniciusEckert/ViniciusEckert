import { text, sprite, rect, frame, svg, rng, SPR } from './pixel.mjs';

export const C = {
  bg: '#1c1917',
  bg2: '#292524',
  line: '#44403c',
  cyan: '#0891b2',
  cyanL: '#22d3ee',
  white: '#ffffff',
  gray: '#a8a29e',
  orange: '#f97316',
  yellow: '#facc15',
  pink: '#f472b6',
};

// níveis do mapa de calor (0 = sem atividade)
const LEVELS = ['#292524', '#155e75', '#0e7490', '#06b6d4', '#67e8f9'];

const blink = (x, y, w, h, fill, dur = '1s') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"><animate attributeName="opacity" values="1;0.2" dur="${dur}" calcMode="discrete" repeatCount="indefinite"/></rect>`;

// ---------------------------------------------------------------- HEADER
export function headerSvg({ periodo, total = 8 }) {
  const W = 800, H = 215;
  const rand = rng(7);
  let b = rect(0, 0, W, H, C.bg);

  for (let i = 0; i < 70; i++) {
    const x = Math.floor(rand() * (W / 4)) * 4;
    const y = Math.floor(rand() * (H / 4)) * 4;
    b += rect(x, y, 4, 4, [C.bg2, C.line, C.cyan][Math.floor(rand() * 3)]);
  }
  for (let i = 0; i < 6; i++) {
    const x = Math.floor(rand() * (W / 4)) * 4;
    const y = Math.floor(rand() * (H / 4)) * 4;
    b += blink(x, y, 4, 4, C.cyanL, `${(1.2 + i * 0.35).toFixed(2)}s`);
  }

  // título com sombra
  b += text('VINICIUS ECKERT', W / 2 + 4, 38, 9, C.cyan, 'middle');
  b += text('VINICIUS ECKERT', W / 2, 34, 9, C.white, 'middle');
  b += sprite(SPR.star, 56, 48, 3, C.yellow);
  b += sprite(SPR.star, W - 56 - 21, 48, 3, C.yellow);

  // subtítulo + cursor piscando
  b += text('BACK-END DEV', W / 2, 112, 4, C.cyanL, 'middle');
  b += blink(W / 2 + 94 + 10, 112, 16, 20, C.cyanL);

  // barra de XP do curso
  b += text(`ENG. SOFTWARE - PERIODO ${periodo}/${total}`, W / 2, 152, 3, C.gray, 'middle');
  const bw = 28, gap = 6;
  const x0 = Math.round((W - (total * bw + (total - 1) * gap)) / 2);
  for (let i = 0; i < total; i++) {
    const x = x0 + i * (bw + gap);
    if (i < periodo - 1) b += rect(x, 176, bw, 18, C.cyan);
    else if (i === periodo - 1) b += blink(x, 176, bw, 18, C.cyanL);
    else b += rect(x, 176, bw, 18, C.bg2);
  }
  return svg(W, H, b, `Vinicius Eckert - Back-end Dev - periodo ${periodo} de ${total}`);
}

// -------------------------------------------------------------- ATIVIDADE
const MESES = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];

export function activitySvg({ weeks, total, current, longest }) {
  const W = 520, H = 268;
  let b = frame(W, H, C.cyan, C.bg);

  b += text('DIAS ATIVOS', 24, 20, 4, C.cyanL);
  b += text('ULTIMOS 12 MESES', W - 24, 26, 2, C.gray, 'end');

  const cols = [
    { cx: 95, icon: SPR.heart, color: C.pink, n: total, label: 'CONTRIBUICOES' },
    { cx: 260, icon: SPR.flame, color: C.orange, n: current, label: 'STREAK ATUAL' },
    { cx: 425, icon: SPR.trophy, color: C.yellow, n: longest, label: 'MAIOR STREAK' },
  ];
  for (const c of cols) {
    b += sprite(c.icon, c.cx - 12, 54, 3, c.color);
    b += text(c.n, c.cx, 86, 5, C.white, 'middle');
    b += text(c.label, c.cx, 118, 2, C.gray, 'middle');
  }

  // mapa de calor do último ano (até 53 semanas)
  const shown = weeks.slice(-53);
  const cell = 7, pitch = 9;
  const x0 = Math.floor((W - (shown.length * pitch - 2)) / 2);
  const y0 = 158;
  const all = shown.flat().map((d) => d.count);
  const max = Math.max(1, ...all);
  const level = (n) => (n === 0 ? 0 : Math.min(4, Math.ceil((n / max) * 4)));
  const lastDate = shown.at(-1)?.at(-1)?.date;

  let prevMonth = -1, lastLabelX = -99;
  shown.forEach((week, i) => {
    const x = x0 + i * pitch;
    const m = new Date(week[0].date + 'T00:00:00Z').getUTCMonth();
    if (m !== prevMonth && x - lastLabelX >= 36) {
      b += text(MESES[m], x, 142, 2, C.gray);
      lastLabelX = x;
    }
    prevMonth = m;
    for (const d of week) {
      const row = new Date(d.date + 'T00:00:00Z').getUTCDay();
      const y = y0 + row * pitch;
      if (d.date === lastDate) b += blink(x, y, cell, cell, C.white, '0.8s');
      else b += rect(x, y, cell, cell, LEVELS[level(d.count)]);
    }
  });

  // legenda
  const lx = W - 24;
  const sqX = lx - 30 - 8 - 56;
  b += text('MAIS', lx, 236, 2, C.gray, 'end');
  LEVELS.forEach((c, i) => { b += rect(sqX + i * 12, 236, 8, 8, c); });
  b += text('MENOS', sqX - 8, 236, 2, C.gray, 'end');

  return svg(W, H, b, `Dias ativos: ${total} contribuicoes, streak atual ${current}, maior streak ${longest}`);
}

// ------------------------------------------------------------------ STATS
export function statsSvg({ stars, commits, prs, issues, langs }) {
  const W = 520, H = 336;
  let b = frame(W, H, C.cyan, C.bg);
  b += text('ESTATISTICAS', 24, 18, 4, C.cyanL);

  const cells = [
    { icon: SPR.star, color: C.yellow, n: stars, label: 'STARS' },
    { icon: SPR.bolt, color: C.cyanL, n: commits, label: 'COMMITS NO ANO' },
    { icon: SPR.gem, color: C.pink, n: prs, label: 'PULL REQUESTS' },
    { icon: SPR.bug, color: C.orange, n: issues, label: 'ISSUES' },
  ];
  cells.forEach((c, i) => {
    const x = 28 + (i % 2) * 240;
    const y = 58 + Math.floor(i / 2) * 50;
    b += sprite(c.icon, x, y + 2, 3, c.color);
    b += text(c.n, x + 36, y, 4, C.white);
    b += text(c.label, x + 36, y + 26, 2, C.gray);
  });

  b += rect(24, 160, W - 48, 2, C.bg2);
  b += text('TOP LINGUAGENS', 24, 176, 3, C.cyanL);

  const blocks = 18;
  langs.slice(0, 5).forEach((l, i) => {
    const y = 208 + i * 24;
    b += text(l.name, 28, y, 3, C.white);
    const filled = l.pct > 0 ? Math.max(1, Math.round((l.pct / 100) * blocks)) : 0;
    for (let k = 0; k < blocks; k++) {
      b += rect(170 + k * 14, y, 12, 15, k < filled ? l.color || C.cyan : C.bg2);
    }
    b += text(`${l.pct.toFixed(1)}%`, W - 28, y, 3, C.gray, 'end');
  });

  return svg(W, H, b, 'Estatisticas do GitHub e linguagens mais usadas');
}
