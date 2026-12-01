// 必须精确的图形一律程序画：钟表、方块、十格点阵、线条、气球、色卡。

export function clockSVG(h, m, size = 120) {
  const ticks = Array.from({ length: 12 }, (_, i) => {
    const a = (i + 1) * Math.PI / 6, x = 50 + Math.sin(a) * 37, y = 50 - Math.cos(a) * 37;
    return `<text x="${x}" y="${y + 4}" font-size="11" text-anchor="middle" font-weight="700" fill="#3a2a14">${i + 1}</text>`;
  }).join('');
  // 时针：半点时指在两个数正中间
  const ha = ((h % 12) + m / 60) * Math.PI / 6, ma = m * Math.PI / 30;
  const hx = 50 + Math.sin(ha) * 20, hy = 50 - Math.cos(ha) * 20, mx = 50 + Math.sin(ma) * 31, my = 50 - Math.cos(ma) * 31;
  return `<svg class="clock" viewBox="0 0 100 100" width="${size}" height="${size}">
    <circle cx="50" cy="50" r="47" fill="#fffaf0" stroke="#3a2a14" stroke-width="5"/>
    ${ticks}
    <line x1="50" y1="50" x2="${mx}" y2="${my}" stroke="#2a63d6" stroke-width="3.5" stroke-linecap="round"/>
    <line x1="50" y1="50" x2="${hx}" y2="${hy}" stroke="#e23b30" stroke-width="5.5" stroke-linecap="round"/>
    <circle cx="50" cy="50" r="4" fill="#3a2a14"/></svg>`;
}

// 等轴方块：base 是底层格子 [列,行]，tops 是叠在上面的位置
export function cubesSVG(base, tops) {
  const S = 40, cube = (c, r, z) => {
    const x = 150 + (c - r) * S, y = 90 + (c + r) * S / 2 - z * S;
    return `<g transform="translate(${x},${y})">
      <path d="M0 0 L${S} ${-S / 2} L${2 * S} 0 L${S} ${S / 2} Z" fill="#ffd86b" stroke="#5a3d10" stroke-width="2"/>
      <path d="M0 0 L${S} ${S / 2} L${S} ${S * 1.5} L0 ${S} Z" fill="#f0a030" stroke="#5a3d10" stroke-width="2"/>
      <path d="M${S} ${S / 2} L${2 * S} 0 L${2 * S} ${S} L${S} ${S * 1.5} Z" fill="#c8761c" stroke="#5a3d10" stroke-width="2"/></g>`;
  };
  const all = [...base.map(([c, r]) => [c, r, 0]), ...tops.map(([c, r]) => [c, r, 1])];
  all.sort((p, q) => (p[0] + p[1]) - (q[0] + q[1]) || p[2] - q[2]); // 由远到近、由下到上画
  return `<svg viewBox="40 10 360 230" width="330" height="210">${all.map(p => cube(...p)).join('')}</svg>`;
}

function frame(n, color, crossed = 0) { // 十格点阵：每 10 个一排
  let html = '';
  for (let t = 0; t < Math.ceil(n / 10); t++) {
    const k = Math.min(10, n - t * 10);
    html += `<div class="tf">${Array.from({ length: 10 }, (_, i) => `<i class="${i < k ? 'on' : ''} ${i < k && t * 10 + i >= n - crossed ? 'x' : ''}" style="--c:${color}"></i>`).join('')}</div>`;
  }
  return html;
}
export function dotsHTML(c) {
  if (c.a > 20 || c.ans > 20) { // 大数：十根一捆 + 散的
    const rods = n => `<div class="rods">${'<b></b>'.repeat(Math.floor(n / 10))}${'<i></i>'.repeat(n % 10)}</div>`;
    return `<div class="dots">${rods(c.a)}<span>${c.op === '-' ? '−' : '+'}</span>${rods(c.b)}</div>`;
  }
  if (c.op === '+') return `<div class="dots">${frame(c.a, '#3c7ae8')}${frame(c.b, '#ff8c2a')}</div>`;
  if (c.op === '-') return `<div class="dots">${frame(c.a, '#3c7ae8', c.b)}</div>`;
  if (c.op === 'box') return `<div class="dots">${frame(c.a, '#3c7ae8')}</div>`;
  return '';
}

export function lineSVG(kind) {
  const d = {
    zigzag: 'M10 60 L30 20 L50 60 L70 20 L90 60 L110 20 L130 60',
    wave: 'M10 40 Q27 10 45 40 T80 40 T115 40 T140 40',
    arc: 'M15 70 Q75 -20 135 70',
    spiral: 'M75 45 m0 0 a4 4 0 1 1 8 0 a8 8 0 1 1 -16 0 a12 12 0 1 1 24 0 a16 16 0 1 1 -32 0 a20 20 0 1 1 40 0 a24 24 0 1 1 -48 0',
  }[kind];
  return `<svg class="line-svg" viewBox="0 0 150 80" width="150" height="80"><path d="${d}" fill="none" stroke="#3a2a14" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

export function balloonSVG(color) {
  return `<svg class="balloon" viewBox="0 0 60 90" width="72" height="108" shape-rendering="crispEdges">
    <ellipse cx="30" cy="30" rx="22" ry="27" fill="${color}" stroke="#2a1a0a" stroke-width="3"/>
    <rect x="16" y="12" width="6" height="10" fill="#fff8" />
    <path d="M27 57 L33 57 L30 62 Z" fill="${color}" stroke="#2a1a0a" stroke-width="2"/>
    <path d="M30 62 Q24 72 30 78 T30 90" fill="none" stroke="#2a1a0a" stroke-width="2"/></svg>`;
}

export function paletteHTML(colors) {
  return `<div class="palette">${colors.map(c => `<i style="background:${c}"></i>`).join('')}</div>`;
}
