import { createHash } from 'node:crypto';
import * as simpleIcons from 'simple-icons';
import { CLAWD, LINE_ICONS, WANDERER, sprite, word } from './pixels.mjs';
import { scene } from './scenes.mjs';
import { Card, clamp, random, square } from './svg.mjs';

const FULL = 1280;
const HALF = 630;
const DATE = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const date = (iso) => DATE.format(new Date(`${iso}T00:00:00Z`));
const count = (v) => v.toLocaleString('en-US');

function icon(card, slug, x, y, size, fill = 'text') {
  const found = simpleIcons[`si${slug[0].toUpperCase()}${slug.slice(1)}`];
  const art = found ? `<path fill="currentColor" d="${found.path}"/>` : LINE_ICONS[slug] ?? LINE_ICONS.default;
  card.add(`<g color="${card.theme[fill] ?? fill}" transform="translate(${x} ${y}) scale(${size / 24})">${art}</g>`);
}

function wrap(text, width, lines) {
  const out = [''];
  for (const w of text.split(/\s+/)) {
    const line = out.at(-1) ? `${out.at(-1)} ${w}` : w;
    if (line.length <= width) out[out.length - 1] = line;
    else out.push(w);
  }
  if (out.length > lines) throw new Error(`This description needs ${out.length} lines but only ${lines} fit: "${text}"`);
  return out;
}

/** The wanderer, feet on y. Two frames swap while he walks; the first is the resting pose. */
function wanderer(card, x, y, pitch, { from, start, stop, shades = {}, backing }) {
  const colours = { 8: CLAWD, 9: card.theme.card, ...shades };
  const travel = x - from;
  const out = card.leaves(x / card.width);
  const walk = card.animate([
    [0, `opacity:0;transform:translateX(${-travel}px)`], [start, `opacity:0;transform:translateX(${-travel}px)`],
    [start + 0.3, `opacity:1;transform:translateX(${-travel}px)`], [stop, 'opacity:1;transform:none'],
    [out + 0.4, 'opacity:1;transform:none'], [out + 0.9, 'opacity:0;transform:none'], [card.seconds, 'opacity:0;transform:none'],
  ]);
  card.add(`<g class="${walk}">`);
  WANDERER.forEach((lines, frame) => {
    const beats = [];
    for (let t = start; t < stop; t += 0.5) {
      beats.push([t, `opacity:${frame ? 0 : 1}`], [t + 0.24, `opacity:${frame ? 0 : 1}`],
        [t + 0.25, `opacity:${frame ? 1 : 0}`], [Math.min(t + 0.49, stop), `opacity:${frame ? 1 : 0}`]);
    }
    const rest = `opacity:${frame ? 0 : 1}`;
    const cls = card.animate([[0, rest], ...beats, [stop + 0.01, rest], [card.seconds, rest]]);
    const byShade = new Map();
    let solid = '';
    for (const [c, r, s] of sprite(lines)) {
      solid += square(x + c * pitch - 1, y - (lines.length - r) * pitch - 1, pitch + 2);
      byShade.set(s, (byShade.get(s) ?? '') + square(x + c * pitch, y - (lines.length - r) * pitch, pitch - 0.6));
    }
    card.add(`<g class="${cls}"${frame ? ' opacity="0"' : ''}>`);
    if (backing) card.squares(solid, backing);
    for (const [s, d] of byShade) card.squares(d, colours[s] ?? s);
    card.add('</g>');
  });
  card.add('</g>');
}

export function header({ config, theme, face }) {
  const card = new Card({ width: FULL, height: 420, theme, seconds: 14, gusts: [6.4, 10.5],
    label: `${config.fullName}. ${config.role}. ${config.location}.` });
  const rng = random(config.username);

  // Face: 40x40, spreading out from the lit cheek. On a light card the shades flip.
  const [fx, fy, fp] = [30, 30, 9];
  const lum = (hex) => [1, 3, 5].reduce((s, i, k) => s + parseInt(hex.slice(i, i + 2), 16) * [0.3, 0.59, 0.11][k], 0);
  const shadeOf = (v) => (v && lum(theme.card) > 128 ? 8 - v : v);
  card.field(fx, fy, 40, 40, fp, 1);
  const groups = new Map();
  face.forEach((v, i) => {
    if (!v) return;
    const [c, r] = [i % 40, Math.floor(i / 40)];
    // The dark side frays: a few squares are missing, a few have drifted toward the name.
    const fray = clamp((c - 24) / 16) * (v < 3 ? 1 : 0.35);
    if (rng() < fray * 0.3) return;
    const ring = Math.round(Math.hypot(c - 13, r - 20) / 1.5);
    const key = `${ring}|${shadeOf(v)}`;
    groups.set(key, (groups.get(key) ?? '') + square(fx + c * fp, fy + r * fp, fp - 1, rng() < 0.05 ? 1 + Math.floor(rng() * 4) : 0));
  });
  for (const [key, d] of groups) {
    const [ring, shade] = key.split('|').map(Number);
    card.squares(d, shade, card.fade(0.2 + ring * 0.07, 0.1 + ring / 80));
  }
  // He blinks, twice.
  const { blinkRows, blinkCols } = config.photo;
  for (const [a, b] of blinkCols ?? []) {
    for (const r of blinkRows) {
      for (let c = a; c <= b; c++) {
        const skin = face[(Math.max(...blinkRows) + 2) * 40 + c];
        const shut = r === Math.max(...blinkRows) ? Math.max(1, skin - 2) : skin;
        card.squares(square(fx + c * fp, fy + r * fp, fp - 1), shadeOf(shut), card.animate([
          [0, 'opacity:0'], [5.6, 'opacity:0'], [5.65, 'opacity:1'], [5.8, 'opacity:1'], [5.85, 'opacity:0'],
          [9.2, 'opacity:0'], [9.25, 'opacity:1'], [9.38, 'opacity:1'], [9.43, 'opacity:0'],
          [9.6, 'opacity:0'], [9.65, 'opacity:1'], [9.78, 'opacity:1'], [9.83, 'opacity:0'], [card.seconds, 'opacity:0']]), 'opacity="0"');
      }
    }
  }

  // Name: a random contribution graph that turns into letters.
  const { cells, cols: letters } = word(config.shortName);
  const left = 430;
  const cols = Math.max(letters + 4, 37);
  const pitch = Math.floor((1250 - left) / cols);
  const rows = Math.floor(204 / pitch);
  const [ox, oy] = [Math.floor((cols - letters) / 2), Math.floor((rows - 7) / 2)];
  const top = 92;
  const lit = new Map(cells.map(([c, r]) => [`${c + ox},${r + oy}`, true]));
  card.text(left, 64, config.fullName, { size: 26, bold: true });
  card.text(1250, 64, `@${config.username}`, { size: 22, fill: theme.secondary, anchor: 'end' });
  card.field(left, top, cols, rows, pitch, 3);
  const graph = new Map();
  const reach = (c) => 1.7 + c * 0.05;
  let clip = '';
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const [x, y] = [left + c * pitch, top + r * pitch];
      const level = Math.max(0, Math.floor(rng() * 8.5) - 3);
      if (level) graph.set(`${c}|${level}`, (graph.get(`${c}|${level}`) ?? '') + square(x, y, pitch - 3));
      if (lit.has(`${c},${r}`)) {
        const d = square(x, y, pitch - 3, rng() < 0.16 ? 1 + Math.floor(rng() * 4) : 0);
        clip += d;
        card.squares(d, rng() < 0.2 ? 6 : 7, card.pop(reach(c), x / FULL));
      } else if (rng() < 0.1) {
        card.squares(square(x, y, pitch - 3), 1, card.pop(reach(c) + 0.2, x / FULL));
      }
    }
  }
  for (const [key, d] of graph) {
    const [c, level] = key.split('|').map(Number);
    card.squares(d, level, card.ghost(0.15 + ((c * 7) % 11) * 0.07, reach(c) + 0.15), 'opacity="0"');
  }
  // Light passing over the letters.
  const [clipId, glow] = [card.id('c'), card.id('g')];
  card.defs.push(`<clipPath id="${clipId}"><path d="${clip}"/></clipPath>`,
    `<linearGradient id="${glow}"><stop stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`);
  const span = cols * pitch + 260;
  const pass = (a, b) => [[a - 0.01, 'opacity:0;transform:none'], [a, 'opacity:1;transform:none'], [b, `opacity:1;transform:translateX(${span}px)`], [b + 0.01, `opacity:0;transform:translateX(${span}px)`]];
  card.add(`<g clip-path="url(#${clipId})"><rect class="${card.animate([[0, 'opacity:0;transform:none'], ...pass(4, 5.6), [5.7, 'opacity:0;transform:none'], ...pass(8.4, 10), [card.seconds, 'opacity:0;transform:none']])}" x="${left - 240}" y="${top}" width="220" height="${rows * pitch}" fill="url(#${glow})" opacity="0"/></g>`);

  const base = top + rows * pitch;
  card.text(left, base + 48, config.role, { size: 25, bold: true, cls: card.fade(2.2, 0.4, 16) });
  const pin = [[1, 0], [2, 0], [0, 1], [3, 1], [0, 2], [3, 2], [1, 3], [2, 3], [1, 4], [2, 4]];
  card.squares(pin.map(([c, r]) => square(left + c * 5, base + 69 + r * 5, 4.4)).join(''), 6, card.fade(2.5, 0.4, 16));
  card.text(left + 32, base + 87, config.location, { size: 22, fill: theme.secondary, cls: card.fade(2.5, 0.4, 16) });
  card.brush(940, base + 66, 310, 6, 5, { at: 2.6 });
  return card.dust(9);
}

export function about({ config, theme }) {
  const step = 66;
  const top = 128;
  const items = config.about.map((a) => ({ ...a, hash: createHash('sha1').update(a.message).digest('hex').slice(0, 7) }));
  const card = new Card({ width: FULL, height: top + step * (items.length - 1) + 50, theme, built: 1.2 + (items.length - 1) * 0.75,
    label: `About: ${items.map((a) => `${a.message} (${a.date})`).join('; ')}.` });
  card.title('About', '$ git log --graph');
  const [x0, x1, p] = [36, 80, 11];
  const speed = (y) => 0.6 + ((y - top) / step) * 0.75;
  const down = (y) => (y - top) / (step * items.length); // gusts run down the log
  // The trunk, and a side branch for whatever is still being learned.
  for (let y = top + p; y < top + step * (items.length - 1); y += p) card.squares(square(x0 + 5, y, 8), 3, card.pop(speed(y), 0.05, down(y)));
  items.forEach((item, i) => {
    const y = top + i * step;
    if (!item.branch) return;
    const steps = Math.floor(step / p) - 1;
    for (let k = 1; k <= steps; k++) {
      const x = x0 + 5 + ((x1 - x0) * k) / (steps + 1);
      if (i > 0) card.squares(square(x, y - step + k * p + 3, 8), 2, card.pop(speed(y - step + k * p), 0.05, down(y - step + k * p)));
      if (i < items.length - 1) card.squares(square(x, y + step - k * p + 3, 8), 2, card.pop(speed(y + step - k * p), 0.05, down(y + step - k * p)));
    }
  });
  items.forEach((item, i) => {
    const y = top + i * step;
    const at = speed(y);
    card.squares(square(item.branch ? x1 : x0, y - 5, 19), i ? 5 : 7, card.pop(at, 0.05, down(y)));
    let x = 124;
    card.text(x, y + 12, item.hash, { size: 23, fill: card.shades[5], cls: card.fade(at, 0.15, 14) });
    x += 7 * 13.8 + 22;
    if (i === 0) {
      card.text(x, y + 12, '(HEAD -> main)', { size: 23, bold: true, cls: card.fade(at + 0.1, 0.25, 14) });
      x += 14 * 13.8 + 22;
    }
    card.text(x, y + 12, item.message, { size: 23, fill: theme.text, cls: card.fade(at + 0.15, 0.4, 14) });
    card.text(FULL - 32, y + 12, item.date, { size: 21, fill: theme.secondary, anchor: 'end', cls: card.fade(at + 0.25, 0.9, 14) });
  });
  return card.dust(5);
}

export function stack({ config, theme }) {
  const tools = config.stack.slice(0, 16);
  const [w, h, gap, top] = [143, 126, 10.3, 92];
  const card = new Card({ width: FULL, height: Math.round(top + Math.ceil(tools.length / 8) * (h + gap) + 22), theme, built: 2.1,
    label: `Tools I use: ${tools.map((t) => t.name).join(', ')}.` });
  card.title('Stack', `${tools.length} tools`);
  const rng = random('stack');
  tools.forEach((tool, i) => {
    const [x, y] = [32 + (i % 8) * (w + gap), top + Math.floor(i / 8) * (h + gap)];
    const at = 0.4 + (i % 8) * 0.13 + Math.floor(i / 8) * 0.35;
    const out = card.leaves(x / FULL);
    const back = card.animate([[0, 'opacity:0;transform:scaleX(1)'], [at - 0.25, 'opacity:0;transform:scaleX(1)'], [at - 0.1, 'opacity:1;transform:scaleX(1)'],
      [at + 0.15, 'opacity:1;transform:scaleX(0)'], [card.seconds, 'opacity:1;transform:scaleX(0)']]);
    const front = card.animate([[0, 'opacity:1;transform:scaleX(0)'], [at + 0.15, 'opacity:1;transform:scaleX(0)'], [at + 0.45, 'opacity:1;transform:none'],
      ...card.ruffle(at + 0.45, x / FULL), [out, 'opacity:1;transform:none'], [out + 0.45, 'opacity:0;transform:translate(34px,-7px)'], [out + 0.46, 'opacity:0;transform:scaleX(0)'], [card.seconds, 'opacity:0;transform:scaleX(0)']]);
    card.add(`<rect class="${back}" opacity="0" x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${card.shades[6]}"/>`);
    card.add(`<g class="${front}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${theme.squares[0]}"/>`);
    // A worn corner on each tile.
    const wear = [];
    for (let k = 0; k < 9; k++) {
      const [c, r] = [Math.floor(rng() ** 2 * 6), Math.floor(rng() ** 2 * 4)];
      wear.push(square(x + w - 13 - c * 7, y + 6 + r * 7, 6));
    }
    card.squares(wear.join(''), 1);
    icon(card, tool.icon, x + w / 2 - 23, y + 22, 46);
    card.text(x + w / 2, y + 104, tool.name, { size: 20, anchor: 'middle' });
    card.add('</g>');
  });
  return card;
}

const TOWERS = {
  commits: ['Commits', 'commits'], prs: ['PRs', 'pull requests'], merged: ['Merged', 'merged pull requests'], issues: ['Issues', 'issues'], stars: ['Stars', 'stars'],
  repos: ['Repos', 'repositories'], releases: ['Releases', 'releases'], followers: ['Followers', 'followers'],
  activeDays: ['Days/yr', 'active days in the last year'],
};

export function stats({ config, theme, data, sample }) {
  const values = { ...data, activeDays: data.calendar.weeks.flat().filter((d) => d.count).length };
  // Five towers fit. Anything still at zero gives up its place to the next one in the list.
  const order = [...config.stats].sort((a, b) => (values[a] === 0) - (values[b] === 0)).slice(0, 5);
  const shown = config.stats.filter((k) => order.includes(k));
  const card = new Card({ width: HALF, height: 392, theme, built: 2.8,
    label: `${sample ? 'Sample data. ' : ''}GitHub activity${data.withPrivate ? ', private repositories included' : ' in public repositories'}: ${shown.map((k) => `${count(values[k])} ${TOWERS[k][1]}`).join(', ')}.` });
  card.title('Stats', sample ? '' : data.asOf ? `as of ${date(data.asOf)}` : data.withPrivate ? 'private included' : 'public, all time');
  if (sample) card.sampleLabel();
  const [p, rows, floor] = [19, 11, 340];
  const top = Math.log10(Math.max(...shown.map((k) => values[k]), 9) + 1);
  const slot = (HALF - 64) / shown.length;
  const rng = random('stats');
  card.field(32, floor - rows * p, Math.floor((HALF - 64) / p), rows, p, 3);
  shown.forEach((key, i) => {
    const x = 32 + Math.round((i * slot + (slot - 4 * p) / 2) / p) * p;
    const height = values[key] ? Math.max(1, Math.round((Math.log10(values[key] + 1) / top) * (rows - 2))) : 0;
    const out = card.leaves((x + 38) / HALF);
    for (let r = 0; r < height; r++) {
      const at = 0.4 + i * 0.16 + r * 0.17;
      const fall = card.animate([[0, 'opacity:0;transform:translateY(-84px)'], [at, 'opacity:0;transform:translateY(-84px)'], [at + 0.08, 'opacity:1;transform:translateY(-74px)'],
        [at + 0.32, 'opacity:1;transform:translateY(3px)'], [at + 0.4, 'opacity:1;transform:none'], ...card.ruffle(at + 0.4, (x + 38) / HALF), [out, 'opacity:1;transform:none'],
        [out + 0.5, 'opacity:0;transform:translate(34px,-7px)'], [card.seconds, 'opacity:0;transform:translate(34px,-7px)']]);
      card.add(`<g class="${fall}">`);
      for (let c = 0; c < 4; c++) {
        const shade = r === height - 1 ? 7 : clamp(Math.round(2 + (r / height) * 4 + rng() * 1.4 - 0.4), 1, 6);
        card.squares(square(x + c * p, floor - (r + 1) * p, p - 3, rng() < 0.1 ? 1 + Math.floor(rng() * 4) : 0), shade);
      }
      card.add('</g>');
    }
    card.text(x + 2 * p, floor - height * p - 12, count(values[key]), { size: 26, bold: true, anchor: 'middle', cls: card.fade(0.8 + i * 0.16 + height * 0.17, x / HALF) });
    card.text(x + 2 * p, floor + 30, TOWERS[key][0], { size: 20, fill: theme.secondary, anchor: 'middle' });
  });
  return card;
}

export function languages({ theme, data, sample }) {
  const all = Object.entries(data.languages).sort((a, b) => b[1] - a[1]);
  const total = all.reduce((s, [, v]) => s + v, 0) || 1;
  const main = all.slice(0, 5).filter(([, v]) => v / total >= 0.005);
  const rest = total - main.reduce((s, [, v]) => s + v, 0);
  const parts = (rest > 0 ? [...main, ['Other', rest]] : main).map(([name, v]) => ({ name, exact: (v / total) * 100, squares: Math.floor((v / total) * 100) }));
  // Hand out the squares lost to rounding, largest remainder first, so they always total 100.
  let spare = 100 - parts.reduce((s, x) => s + x.squares, 0);
  for (const part of [...parts].sort((a, b) => (b.exact % 1) - (a.exact % 1))) if (spare-- > 0) part.squares++;
  const share = (x) => (x.squares ? `${x.squares}%` : '<1%');
  const card = new Card({ width: HALF, height: 392, theme, built: 3.8,
    label: `${sample ? 'Sample data. ' : ''}Languages in public repositories, by code size: ${parts.map((x) => `${x.name} ${share(x)}`).join(', ')}.` });
  card.title('Languages', sample ? '' : 'public code');
  if (sample) card.sampleLabel();
  const shades = [7, 4, 6, 3, 5, 2];
  const [x0, y0, p] = [32, 98, 26.4];
  card.field(x0, y0, 10, 10, p, 3.4);
  const rng = random('languages');
  let k = 0;
  parts.forEach((part, i) => {
    for (let s = 0; s < part.squares; s++, k++) {
      const [c, r] = [k % 10, Math.floor(k / 10)];
      card.squares(square(x0 + c * p, y0 + r * p, p - 3.4, rng() < 0.08 ? 1 + Math.floor(rng() * 4) : 0), shades[i], card.pop(0.4 + k * 0.03, c / 20));
    }
    const y = y0 + 24 + i * 45;
    const at = 0.5 + Math.max(0, k - part.squares) * 0.03;
    card.squares(square(332, y - 16, 18), shades[i], card.pop(at, 0.6));
    card.text(362, y, part.name, { size: 22, cls: card.fade(at, 0.7, 12) });
    card.text(HALF - 32, y, share(part), { size: 22, bold: true, anchor: 'end', cls: card.fade(at + 0.1, 0.9, 12) });
  });
  return card;
}

export function streaks(calendar) {
  const days = calendar.weeks.flat();
  const runs = [];
  days.forEach((d, i) => {
    if (!d.count) return;
    if (i && days[i - 1].count) runs.at(-1).push(d);
    else runs.push([d]);
  });
  const longest = runs.reduce((a, b) => (b.length > a.length ? b : a), []);
  const last = runs.at(-1);
  // Today may still be empty, so a run that ended yesterday is still going.
  const current = last && [days.at(-1), days.at(-2)].includes(last.at(-1)) ? last : [];
  return { days, longest, current };
}

export function streak({ theme, data, sample }) {
  const { days, longest, current } = streaks(data.calendar);
  const range = (run) => (run.length > 1 ? `${date(run[0].date)} - ${date(run.at(-1).date)}` : run.length ? date(run[0].date) : 'Next commit starts one');
  const plural = (v) => `${v} day${v === 1 ? '' : 's'}`;
  const facts = [
    ['Contributions', count(data.calendar.total), range(days)],
    ['Current streak', plural(current.length), range(current)],
    ['Longest streak', plural(longest.length), range(longest)],
  ];
  const perDay = Math.min(0.5, 3 / Math.max(1, longest.length));
  const card = new Card({ width: FULL, height: 356, theme, built: 3.2 + longest.length * perDay,
    label: `${sample ? 'Sample data. ' : ''}The last year on GitHub. ${facts.map(([a, b, c]) => `${a}: ${b} (${c})`).join('. ')}.` });
  card.title('One year', '');
  if (sample) card.sampleLabel();
  const { weeks } = data.calendar;
  const p = 15.6;
  const [x0, y0] = [32, 136];
  const marked = new Set(longest.map((d) => d.date));
  const levels = [0, 2, 3, 5, 6];
  let month = '';
  let lastLabel = -9;
  weeks.forEach((week, w) => {
    const x = x0 + w * p;
    const name = new Date(`${week[0].date}T00:00:00Z`).toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
    if (name !== month && w - lastLabel > 2 && w < weeks.length - 1) {
      card.text(x, y0 - 14, name, { size: 18, fill: theme.secondary });
      lastLabel = w;
    }
    month = name;
    const byLevel = new Map();
    for (const d of week) {
      const r = new Date(`${d.date}T00:00:00Z`).getUTCDay();
      byLevel.set(d.level, (byLevel.get(d.level) ?? '') + square(x, y0 + r * p, p - 2.6));
    }
    for (const [level, d] of byLevel) card.squares(d, levels[level], card.pop(0.3 + w * 0.035, x / FULL, w / weeks.length));
  });
  // The longest streak lights up one day at a time, each square a little larger than its neighbours.
  let k = 0;
  weeks.forEach((week, w) => week.forEach((d) => {
    if (!marked.has(d.date)) return;
    const r = new Date(`${d.date}T00:00:00Z`).getUTCDay();
    const [x, y] = [x0 + w * p, y0 + r * p];
    const at = 2.6 + k++ * perDay;
    card.squares(square(x - 1.3, y - 1.3, p), '#FFFFFF', card.pop(at, x / FULL));
    card.squares(square(x - 9, y - 9, p + 15), '#FFFFFF', card.ghost(at, at + 0.7, 0.35, 0.15), 'opacity="0"');
  }));
  const low = y0 + 7 * p + 34;
  card.text(x0, low, 'Less', { size: 18, fill: theme.secondary });
  levels.forEach((s, i) => card.squares(square(x0 + 56 + i * 18, low - 13, 14), s));
  card.text(x0 + 156, low, 'More', { size: 18, fill: theme.secondary });
  card.squares(square(x0 + 232, low - 13.5, 15.6), '#FFFFFF');
  card.text(x0 + 256, low, 'Longest streak', { size: 18, fill: theme.secondary });
  const side = 902;
  facts.forEach(([label, value, when], i) => {
    const y = 118 + i * 84;
    card.text(side, y, label, { size: 21, fill: theme.secondary });
    card.text(FULL - 32, y, value, { size: 28, bold: true, anchor: 'end', cls: card.fade(1 + i * 0.4, 0.9, 12) });
    card.text(side, y + 30, when, { size: 18, fill: theme.secondary, cls: card.fade(1.1 + i * 0.4, 0.8, 12) });
  });
  return card.dust(5);
}

export function projectsHeading({ config, theme }) {
  const card = new Card({ width: FULL, height: 232, theme, seconds: 12, gusts: [], label: `${config.projectsHeading}: ${config.projects.map((x) => x.name).join(', ')}.` });
  const p = 8;
  const [cols, rows] = [FULL / p, 29];
  const rng = random('night');
  const at = (c, r) => square(c * p, r * p, p - 1);
  // Moon, with a few worn patches.
  const [mc, mr, radius] = [122, 12, 9.4];
  const moon = new Map();
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const dist = Math.hypot(c + 0.5 - mc, r + 0.5 - mr);
      if (dist > radius) {
        const halo = clamp(1 - (dist - radius) / 7);
        if (rng() < halo * 0.35) moon.set('30|1', (moon.get('30|1') ?? '') + at(c, r));
        continue;
      }
      const crater = [[-3, -4, 2.2], [4, 2, 1.8], [-5, 3, 1.4], [2, -6, 1.2]].some(([a, b, s]) => Math.hypot(c - mc - a, r - mr - b) < s);
      const shade = crater ? 5 : rng() < 0.18 ? 6 : 7;
      const key = `${Math.round(r)}|${shade}`;
      moon.set(key, (moon.get(key) ?? '') + at(c, r));
    }
  }
  for (const [key, d] of moon) {
    const [row, shade] = key.split('|').map(Number);
    card.squares(d, shade, card.fade(0.2 + (30 - row) * 0.03, 0.95));
  }
  // Two ridges and the road.
  const ridge = (base, swing, seed) => {
    const r = random(seed);
    const [a, b] = [r() * 6, r() * 6];
    return (c) => Math.round(base + Math.sin(c / 13 + a) * swing + Math.sin(c / 5.3 + b) * swing * 0.35);
  };
  for (const [height, shade, start] of [[ridge(20, 2.6, 'far'), 1, 0.2], [ridge(24, 1.5, 'near'), 2, 0.4]]) {
    const chunks = new Map();
    for (let c = 0; c < cols; c++) {
      for (let r = height(c); r < 26; r++) {
        if (rng() < 0.05) continue;
        const key = Math.floor(c / 10);
        chunks.set(key, (chunks.get(key) ?? '') + at(c, r));
      }
    }
    for (const [key, d] of chunks) card.squares(d, shade, card.fade(start + key * 0.06, key / 16));
  }
  let road = '';
  for (let c = 0; c < cols; c++) if (rng() > 0.06) road += at(c, 26);
  card.squares(road, 4);
  // Grass, bent by the wind.
  for (let i = 0; i < 26; i++) {
    const c = Math.floor(rng() * cols);
    const tall = 2 + Math.floor(rng() * 3);
    const blade = Array.from({ length: tall }, (_, k) => square((c + (k > 1 ? 1 : 0)) * p, (25 - k) * p, p - 1)).join('');
    const sway = rng() * 0.6;
    card.squares(blade, 4, card.animate([[0, 'transform:skewX(0deg)'], ...[1, 3, 5, 7, 9].flatMap((t) => [[t + sway, 'transform:skewX(-14deg)'], [t + 1 + sway, 'transform:skewX(0deg)']]), [card.seconds, 'transform:skewX(0deg)']], 'ease-in-out'));
  }
  // On the moon the hat would vanish, so here the hat and cloak are a silhouette.
  wanderer(card, 890, 26 * p, 7, { from: 560, start: 0.5, stop: 7.5, shades: { 2: 0, 3: 1, 4: 2, 5: 1, 7: 3 }, backing: theme.card });
  card.text(32, 78, config.projectsHeading, { size: 44, bold: true });
  card.brush(32, 98, 420, 6, 6, { at: 0.3 });
  return card.dust(10, 0, 200);
}

export function project({ config, theme, index }) {
  const item = config.projects[index];
  const card = new Card({ width: HALF, height: 436, theme, built: 5.8 + (index % 3) * 0.3, hold: 2.2,
    label: `${item.name}: ${item.description} ${[item.language, ...item.tags].join(', ')}.` });
  scene(card, item, 26, 26, 10);
  card.text(28, 262, item.name, { size: 30, bold: true });
  card.brush(28 + item.name.length * 18 + 20, 242, HALF - 60 - item.name.length * 18 - 20, 4, 5, { at: 0.2 });
  wrap(item.description, 44, 3).forEach((line, i) => card.text(28, 300 + i * 30, line, { size: 21.5, fill: theme.secondary }));
  card.squares(square(28, 393, 17), 7);
  card.text(54, 409, item.language, { size: 21, bold: true });
  let x = HALF - 28;
  for (const tag of [...item.tags].reverse()) {
    const w = tag.length * 12 + 22;
    x -= w;
    card.add(`<rect x="${x}" y="386" width="${w}" height="33" rx="5" fill="${theme.squares[0]}"/>`);
    card.text(x + w / 2, 409, tag, { size: 20, anchor: 'middle' });
    x -= 10;
  }
  return card;
}

export function link({ config, theme, index }) {
  const item = config.links[index];
  const card = new Card({ width: 294, height: 84, theme, seconds: 3 + index * 0.4, label: item.name });
  icon(card, item.icon, 26, 26, 32);
  card.text(76, 50, item.name, { size: 23, bold: true });
  const arrow = [[0, 3], [1, 2], [2, 1], [3, 0], [1, 0], [2, 0], [3, 1], [3, 2]];
  const at = 0.6 + index * 0.3;
  const nudge = card.animate([[0, 'transform:none'], [at, 'transform:none'], [at + 0.3, 'transform:translate(6px,-6px)'], [at + 0.7, 'transform:none'], [card.seconds, 'transform:none']], 'ease-in-out');
  card.squares(arrow.map(([c, r]) => square(244 + c * 6, 31 + r * 6, 5.4)).join(''), 6, nudge);
  return card;
}

export function footer({ theme }) {
  const card = new Card({ width: FULL, height: 208, theme, seconds: 11.4, gusts: [7.2], label: 'git push origin main. Everything up-to-date.' });
  const command = '$ git push origin main';
  [...command].forEach((c, i) => c !== ' ' && card.text(32 + i * 14.4, 54, c, { size: 24, bold: true, cls: card.fade(0.2 + i * 0.045, 0.1) }));
  const [p, floor, cols, start, stop] = [19, 150, 64, 1.4, 6.6];
  card.field(32, floor, cols, 1, p, 3);
  const rng = random('road');
  const pass = (c) => start + 0.25 + ((c * p) / (cols * p - 60)) * (stop - start - 0.25);
  for (let c = 0; c < cols; c++) {
    const shade = clamp(Math.round(2 + (c / cols) * 5 + rng() * 1.4 - 0.7), 2, 7);
    card.squares(square(32 + c * p, floor, p - 3, rng() < 0.12 ? 1 + Math.floor(rng() * 4) : 0), shade, card.pop(Math.min(pass(c), stop + 0.1), c / cols));
  }
  wanderer(card, 1128, floor - 2, 5, { from: 20, start, stop });
  card.text(32, 98, 'Everything up-to-date', { size: 22, fill: theme.secondary, cls: card.fade(stop + 0.4, 0.1, 14) });
  return card.dust(9);
}
