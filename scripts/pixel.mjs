// Primitivas de pixel art: fonte bitmap 3x5, sprites e helpers de SVG.
// Tudo é desenhado com <rect>, então não depende de fontes externas
// (o GitHub bloqueia recursos externos dentro de SVGs em README).

const RAW = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011',
  D: '110101101101110', E: '111100110100111', F: '111100110100100',
  G: '011100101101011', H: '101101111101101', I: '111010010010111',
  J: '001001001101010', K: '101101110101101', L: '100100100100111',
  M: '101111111101101', N: '110101101101101', O: '010101101101010',
  P: '110101110100100', Q: '010101101110011', R: '110101110101101',
  S: '011100010001110', T: '111010010010010', U: '101101101101111',
  V: '101101101101010', W: '101101111111101', X: '101101010101101',
  Y: '101101010010010', Z: '111001010100111',
  0: '111101101101111', 1: '010110010010111', 2: '110001010100111',
  3: '110001110001110', 4: '101101111001001', 5: '111100110001110',
  6: '011100111101111', 7: '111001010010010', 8: '111101111101111',
  9: '111101111001110',
  ' ': '000000000000000', '/': '001001010100100', '-': '000000111000000',
  '.': '000000000000010', '_': '000000000000111', '%': '101001010100101',
  '+': '000010111010000', '#': '010111010111010',
};

export const FONT = Object.fromEntries(
  Object.entries(RAW).map(([k, v]) => [
    k,
    [v.slice(0, 3), v.slice(3, 6), v.slice(6, 9), v.slice(9, 12), v.slice(12, 15)],
  ]),
);

export const SPR = {
  flame: ['00010000', '00011000', '00111000', '01111100', '01111110', '11111110', '01111100', '00111000'],
  trophy: ['01111110', '11111111', '11111111', '01111110', '00111100', '00011000', '00011000', '01111110'],
  heart: ['01100110', '11111111', '11111111', '11111111', '01111110', '00111100', '00011000'],
  star: ['0001000', '0001000', '1111111', '0111110', '0011100', '0110110', '1100011'],
  bolt: ['0000110', '0001100', '0011000', '0111111', '0001100', '0011000', '0110000'],
  gem: ['0111110', '1111111', '0111110', '0011100', '0001000'],
  bug: ['1010101', '0111110', '1111111', '1111111', '0111110', '1010101'],
};

export const rect = (x, y, w, h, fill) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;

// junta pixels horizontais vizinhos numa linha só (SVG bem menor)
function runs(row) {
  const out = [];
  let start = -1;
  for (let i = 0; i <= row.length; i++) {
    const on = row[i] === '1';
    if (on && start < 0) start = i;
    if (!on && start >= 0) { out.push([start, i - start]); start = -1; }
  }
  return out;
}

export const textWidth = (str, k) => Math.max(0, str.length * 4 * k - k);

export function text(str, x, y, k, fill, anchor = 'start') {
  const s = String(str).toUpperCase();
  const w = textWidth(s, k);
  const ox = anchor === 'middle' ? Math.round(x - w / 2) : anchor === 'end' ? x - w : x;
  let out = '';
  [...s].forEach((ch, i) => {
    const g = FONT[ch] || FONT[' '];
    g.forEach((row, r) => {
      for (const [c, n] of runs(row)) {
        out += `<rect x="${ox + i * 4 * k + c * k}" y="${y + r * k}" width="${n * k}" height="${k}"/>`;
      }
    });
  });
  return `<g fill="${fill}">${out}</g>`;
}

export function sprite(rows, x, y, k, fill) {
  let out = '';
  rows.forEach((row, r) => {
    for (const [c, n] of runs(row)) {
      out += `<rect x="${x + c * k}" y="${y + r * k}" width="${n * k}" height="${k}"/>`;
    }
  });
  return `<g fill="${fill}">${out}</g>`;
}

// moldura com cantos "chanfrados" estilo 8-bit
export function frame(w, h, border, bg, t = 4) {
  return (
    rect(t, 0, w - 2 * t, h, bg) +
    rect(0, t, w, h - 2 * t, bg) +
    rect(t, 0, w - 2 * t, t, border) +
    rect(t, h - t, w - 2 * t, t, border) +
    rect(0, t, t, h - 2 * t, border) +
    rect(w - t, t, t, h - 2 * t, border)
  );
}

export const svg = (w, h, body, title = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" role="img" aria-label="${title}"><title>${title}</title>${body}</svg>\n`;

// mulberry32: aleatório determinístico (as estrelas não mudam a cada execução)
export function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
