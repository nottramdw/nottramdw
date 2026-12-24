// The drawing kit every card uses: squares, text, one shared animation clock, fonts.
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import subsetFont from 'subset-font';

const require = createRequire(import.meta.url);
const FONT_FILES = ['latin', 'vietnamese', 'latin-ext'];

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const n = (v) => String(Math.round(v * 100) / 100);
export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Repeatable random numbers, so a card only changes when its data does. */
export function random(seed) {
  let h = 2166136261;
  for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function mix(a, b, t) {
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const [x, y] = [rgb(a), rgb(b)];
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}

/** Shade 0 (empty) to 7 (full), interpolated through the five square colours. */
export function ramp(squares, steps = 7) {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const p = (i / steps) * (squares.length - 1);
    const k = Math.min(Math.floor(p), squares.length - 2);
    return mix(squares[k], squares[k + 1], p - k);
  });
}

/** Path data for one square. The matching stroke rounds its corners. chip bites one corner off. */
export function square(x, y, size, chip = 0) {
  const s = size - 2;
  const [l, t] = [x + 1, y + 1];
  if (!chip) return `M${n(l)} ${n(t)}h${n(s)}v${n(s)}h${n(-s)}z`;
  const c = s * 0.42;
  return [
    `M${n(l + c)} ${n(t)}h${n(s - c)}v${n(s)}h${n(-s)}v${n(c - s)}z`,
    `M${n(l)} ${n(t)}h${n(s - c)}l${n(c)} ${n(c)}v${n(s - c)}h${n(-s)}z`,
    `M${n(l)} ${n(t)}h${n(s)}v${n(s - c)}h${n(-c)}v${n(c)}h${n(c - s)}z`,
    `M${n(l)} ${n(t)}h${n(s)}v${n(s)}h${n(c - s)}l${n(-c)} ${n(-c)}z`,
  ][(chip - 1) % 4];
}

export class Card {
  /**
   * A card in a README cannot know when it scrolls into view: its clock starts with the page.
   * So no card may rest for long. built is when its story ends; gusts keep it moving for hold
   * seconds more, then the wind clears it and it plays again.
   */
  constructor({ width, height, theme, built, hold = 4.4, seconds = built + hold + 1.7, gusts, label }) {
    seconds = Math.round(seconds * 10) / 10;
    Object.assign(this, { width, height, theme, seconds, label });
    this.out = seconds - 1.7; // when the wind starts to clear the card
    this.gusts = gusts ?? [];
    if (!gusts) for (let t = built + 0.4; t + 1.4 <= this.out; t += 2.1) this.gusts.push(t);
    this.shades = ramp(theme.squares);
    this.rng = random(label);
    this.body = [];
    this.defs = [];
    this.rules = new Map();
    this.chars = { 500: new Set(), 800: new Set() };
    this.ids = 0;
  }

  add(markup) { this.body.push(markup); return this; }
  id(prefix) { return `${prefix}${++this.ids}`; }

  /** frames: [[seconds, css], ...]. Equal timelines share one class. */
  animate(frames, easing = 'linear') {
    const steps = new Map();
    for (const [at, css] of frames) {
      const pct = n(clamp(at / this.seconds) * 100);
      steps.set(css, [...(steps.get(css) ?? []), pct]);
    }
    const css = [...steps].map(([rule, at]) => `${at.map((p) => `${p}%`).join(',')}{${rule}}`).join('');
    const key = `${easing}|${css}`;
    if (!this.rules.has(key)) this.rules.set(key, { name: `a${this.rules.size}`, css, easing });
    return `a ${this.rules.get(key).name}`;
  }

  /** The wind reaches the left of a card first. x is 0 to 1 across the card. */
  leaves(x = 0.5) { return this.out + Math.round(clamp(x) * 8) / 10; }

  /** Frames for the gusts that ruffle something between its arrival and its exit. wave: 0 is hit first, 1 last. */
  ruffle(from, x, wave = x) {
    const rest = 'opacity:1;transform:none';
    return this.gusts.map((g) => g + Math.round(clamp(wave) * 8) / 10)
      .filter((t) => t >= from && t + 0.54 <= this.leaves(x))
      .flatMap((t) => [[t, rest], [t + 0.16, 'opacity:1;transform:translate(6px,-5px) scale(.84)'], [t + 0.36, 'opacity:1;transform:translate(-2px,1px)'], [t + 0.54, rest]]);
  }

  /** A square arrives, holds, then blows away to the right. */
  pop(at, x = 0.5, wave = x) {
    const out = this.leaves(x);
    const start = Math.round(at * 20) / 20;
    return this.animate([
      [0, 'opacity:0;transform:scale(.2)'], [start, 'opacity:0;transform:scale(.2)'],
      [start + 0.16, 'opacity:1;transform:scale(1.18)'],
      [start + 0.28, 'opacity:1;transform:none'], ...this.ruffle(start + 0.28, x, wave), [out, 'opacity:1;transform:none'],
      [out + 0.5, 'opacity:0;transform:translate(34px,-7px) scale(.3)'],
      [out + 0.51, 'opacity:0;transform:scale(.2)'], [this.seconds, 'opacity:0;transform:scale(.2)'],
    ]);
  }

  fade(at, x = 0.5, shift = 0) {
    const out = this.leaves(x);
    const start = Math.round(at * 20) / 20;
    const hidden = `opacity:0${shift ? `;transform:translateX(${-shift}px)` : ''}`;
    const shown = `opacity:1${shift ? ';transform:none' : ''}`;
    return this.animate([[0, hidden], [start, hidden], [start + 0.35, shown], [out, shown],
      [out + 0.45, 'opacity:0'], [this.seconds, hidden]]);
  }

  /** Only visible between two moments. Draw it with opacity 0 so the resting card stays clean. */
  ghost(from, to, peak = 1, ease = 0.2) {
    return this.animate([[0, 'opacity:0'], [from, 'opacity:0'], [from + ease, `opacity:${peak}`],
      [Math.max(from + ease, to - ease), `opacity:${peak}`], [to, 'opacity:0'], [this.seconds, 'opacity:0']]);
  }

  /** Squares as one path. fill is a shade number 0-7 or a colour. */
  squares(d, fill, cls = '', attrs = '') {
    if (!d) return this;
    const colour = typeof fill === 'number' ? this.shades[fill] : fill;
    return this.add(`<path class="q${cls && ` ${cls}`}" color="${colour}"${attrs && ` ${attrs}`} d="${d}"/>`);
  }

  /** A field of empty squares, drawn once as a pattern. */
  field(x, y, cols, rows, pitch, gap = 2, shade = 0) {
    const id = this.id('p');
    this.defs.push(`<pattern id="${id}" x="${n(x)}" y="${n(y)}" width="${n(pitch)}" height="${n(pitch)}" patternUnits="userSpaceOnUse"><path class="q" color="${this.shades[shade]}" d="${square(0, 0, pitch - gap)}"/></pattern>`);
    return this.add(`<rect x="${n(x)}" y="${n(y)}" width="${n(cols * pitch)}" height="${n(rows * pitch)}" fill="url(#${id})"/>`);
  }

  text(x, y, value, { size = 22, bold = false, fill = this.theme.text, anchor, cls = '' } = {}) {
    const weight = bold ? 800 : 500;
    for (const c of String(value)) this.chars[weight].add(c);
    return this.add(`<text x="${n(x)}" y="${n(y)}" font-size="${size}" fill="${fill}"${bold ? ' font-weight="800"' : ''}${anchor ? ` text-anchor="${anchor}"` : ''}${cls && ` class="${cls}"`} xml:space="preserve">${esc(value)}</text>`);
  }

  /** A dry brush stroke made of small squares: solid where it lands, breaking up as it lifts. */
  brush(x, y, width, rows, pitch, { at = 0.3, seconds = 0.7, seed = 'brush' } = {}) {
    const rng = random(`${this.label}${seed}`);
    const cols = Math.floor(width / pitch);
    const chunks = 10;
    const paths = new Map();
    for (let r = 0; r < rows; r++) {
      const edge = Math.abs((r + 0.5) / rows - 0.5) * 2;
      const start = Math.floor(edge * edge * cols * 0.06 + rng() * cols * 0.03);
      const reach = cols * (0.62 + rng() * 0.38) * (1 - edge * 0.18);
      const ink = 0.35 + rng() * 0.65;
      let dry = 0;
      for (let c = start; c < reach; c++) {
        const p = c / cols;
        if (dry > 0) { dry--; continue; }
        if (rng() < 0.02 + p * p * 0.5 * (1.35 - ink)) { dry = Math.floor(rng() * (2 + p * 6)); continue; }
        const shade = clamp(Math.round(7 * (1 - p * 0.75) * (0.55 + ink * 0.5) - rng() * 1.6), 1, 7);
        const key = `${Math.floor(p * chunks)}|${shade}`;
        paths.set(key, (paths.get(key) ?? '') + square(x + c * pitch, y + r * pitch, pitch - 0.8));
      }
    }
    for (const [key, d] of paths) {
      const [chunk, shade] = key.split('|').map(Number);
      const across = (x + (chunk / chunks) * width) / this.width;
      this.add(`<path class="${this.fade(at + (chunk / chunks) * seconds, across)}" fill="${this.shades[shade]}" d="${d}"/>`);
    }
    return this;
  }

  /** A few specks of dust that cross the card on the wind. Moving only, never in the resting card. */
  dust(count = 8, top = 0, bottom = this.height) {
    const rng = random(`${this.label}dust`);
    for (let i = 0; i < count; i++) {
      const size = 3 + Math.floor(rng() * 4);
      const y = top + 12 + rng() * (bottom - top - 24);
      const from = -30 + rng() * this.width * 0.5;
      const to = from + this.width * (0.35 + rng() * 0.4);
      const start = rng() * (this.seconds - 5);
      const end = start + 3.2 + rng() * 1.8;
      const lift = -10 - rng() * 26;
      const cls = this.animate([
        [0, 'opacity:0;transform:none'], [start, 'opacity:0;transform:none'],
        [start + (end - start) * 0.3, `opacity:.55;transform:translate(${n((to - from) * 0.25)}px,${n(lift)}px)`],
        [start + (end - start) * 0.7, `opacity:.4;transform:translate(${n((to - from) * 0.7)}px,${n(lift * 0.3)}px)`],
        [end, `opacity:0;transform:translate(${n(to - from)}px,${n(lift)}px)`],
        [this.seconds, `opacity:0;transform:translate(${n(to - from)}px,${n(lift)}px)`],
      ]);
      this.squares(square(from, y, size), 5, cls, 'opacity="0"');
    }
    return this;
  }

  title(value, right) {
    this.text(32, 57, value, { size: 28, bold: true });
    const end = 32 + value.length * 16.8;
    this.brush(end + 18, 36, 190, 5, 5, { at: 0.1 });
    if (right) this.text(this.width - 32, 55, right, { size: 20, fill: this.theme.secondary, anchor: 'end' });
    return this;
  }

  sampleLabel() {
    this.squares(square(this.width - 188, 36, 10), 5);
    return this.text(this.width - 32, 47, 'Sample data', { size: 20, bold: true, anchor: 'end' });
  }

  async render() {
    const faces = [];
    const families = [];
    for (const [weight, set] of Object.entries(this.chars)) {
      if (!set.size) continue;
      for (const file of FONT_FILES) {
        const wanted = [...set].filter((c) => fontFor(c) === file).join('');
        if (!wanted) continue;
        const family = { latin: 'J', vietnamese: 'V', 'latin-ext': 'E' }[file];
        if (!families.includes(family)) families.push(family);
        const source = await readFile(require.resolve(`@fontsource/jetbrains-mono/files/jetbrains-mono-${file}-${weight}-normal.woff2`));
        const font = await subsetFont(source, wanted, { targetFormat: 'woff2' });
        faces.push(`@font-face{font-family:${family};font-weight:${weight};src:url(data:font/woff2;base64,${font.toString('base64')}) format("woff2")}`);
      }
    }
    const rules = [...this.rules.values()];
    const style = [
      ...faces,
      `text{font-family:${[...families, 'ui-monospace', 'monospace'].join(',')};font-weight:500}`,
      'text[font-weight="800"]{font-weight:800}',
      '.q{fill:currentColor;stroke:currentColor;stroke-width:2;stroke-linejoin:round}',
      '@media (prefers-reduced-motion:no-preference){',
      `.a{animation-duration:${this.seconds}s;animation-iteration-count:infinite;animation-timing-function:linear;transform-box:fill-box;transform-origin:center}`,
      ...rules.map((r) => `.${r.name}{animation-name:${r.name}${r.easing === 'linear' ? '' : `;animation-timing-function:${r.easing}`}}`),
      '}',
      ...rules.map((r) => `@keyframes ${r.name}{${r.css}}`),
    ].join('');
    const { width: w, height: h, theme } = this;
    return [
      `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(this.label)}">`,
      `<style>${style}</style>`,
      `<defs><clipPath id="card"><rect width="${w}" height="${h}" rx="14"/></clipPath>${this.defs.join('')}</defs>`,
      `<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="13" fill="${theme.card}" stroke="${theme.border}" stroke-width="2"/>`,
      `<g clip-path="url(#card)">${this.body.join('\n')}</g>`,
      '</svg>\n',
    ].join('\n');
  }
}

function fontFor(char) {
  const c = char.codePointAt(0);
  if (c <= 0xff || (c >= 0x2000 && c <= 0x206f)) return 'latin';
  if ([0x102, 0x103, 0x110, 0x111, 0x128, 0x129, 0x168, 0x169, 0x1a0, 0x1a1, 0x1af, 0x1b0, 0x20ab].includes(c) || (c >= 0x1ea0 && c <= 0x1ef9)) return 'vietnamese';
  return 'latin-ext';
}
