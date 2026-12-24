// One small pixel film per project, on a 58x19 grid. Pick one with "scene" in config.json.
import { random, square } from './svg.mjs';

export const COLS = 58;
export const ROWS = 19;

function stage(card, x0, y0, pitch) {
  card.field(x0, y0, COLS, ROWS, pitch);
  const cell = (c, r, size = 1) => square(x0 + c * pitch, y0 + r * pitch, size * pitch - 2);
  const put = (cells, shade, cls = '', attrs = '') => card.squares(cells.map(([c, r]) => cell(c, r)).join(''), shade, cls, attrs);
  const at = (c) => (x0 + c * pitch) / card.width;
  return { card, x0, y0, pitch, cell, put, at };
}

const HEAD = ['.555.', '55555', '5.5.5', '55555'];
const glyph = (lines, c0, r0) => lines.flatMap((line, r) => [...line].flatMap((v, c) => (v === '.' ? [] : [[c0 + c, r0 + r]])));

/** betaMultiAgent: the lead hands work to three agents, each on its own branch; a reviewer lets it merge. */
function agents({ card, x0, y0, pitch, put, at }) {
  const trunk = 11;
  const lanes = [5, 11, 17];
  const speed = (c) => 1 + c * 0.075;
  const trail = (cells, shade) => cells.forEach(([c, r]) => put([[c, r]], shade, card.pop(speed(c), at(c))));
  trail([[7, trunk], [8, trunk], [9, trunk]], 4);
  for (const row of lanes) {
    const dir = Math.sign(row - trunk);
    if (dir) {
      const steps = Array.from({ length: 6 }, (_, i) => i + 1);
      trail(steps.map((i) => [9 + i, trunk + dir * i]), 2);
      trail(steps.map((i) => [41 + i, row - dir * i]), 2);
    }
    const from = dir ? 16 : 10;
    const to = dir ? 41 : 47;
    trail(Array.from({ length: to - from + 1 }, (_, i) => [from + i, row]).filter(([c]) => c % 6 !== 0), dir ? 2 : 4);
    for (let c = Math.ceil(from / 6) * 6; c <= to; c += 6) put([[c, row]], 7, card.pop(speed(c), at(c)));
  }
  // The lead.
  put(glyph(HEAD, 1, trunk - 2), 7, card.pop(0.4, at(3)));
  // Agents ride their own lanes and stop before the merge.
  lanes.forEach((row, i) => {
    const stop = 35 - i * 4;
    const travel = (stop - 15) * pitch;
    const out = card.leaves(0.7);
    const walk = card.animate([
      [0, `opacity:0;transform:translateX(${-travel}px)`], [speed(14), `opacity:0;transform:translateX(${-travel}px)`],
      [speed(14) + 0.2, `opacity:1;transform:translateX(${-travel}px)`],
      [speed(stop) + 0.9 + i * 0.25, 'opacity:1;transform:none'], ...card.ruffle(speed(stop) + 0.9 + i * 0.25, 0.7, at(stop)), [out, 'opacity:1;transform:none'],
      [out + 0.5, 'opacity:0;transform:translate(40px,-6px)'], [card.seconds, 'opacity:0;transform:translate(40px,-6px)'],
    ]);
    put(glyph(HEAD, stop, row - 4), 5 + (i % 2), walk);
  });
  // The reviewer's stamp.
  const check = [[50, 11], [51, 12], [52, 13], [53, 12], [54, 11], [55, 10], [56, 9]];
  check.forEach(([c, r], i) => put([[c, r], [c, r - 1]], 7, card.pop(4.9 + i * 0.07, at(c))));
}

/** betaClean: a scan line crosses the disk, junk flies to the bin, the files you keep fall into order. */
function sweep({ card, x0, y0, pitch, cell, put, at }) {
  const rng = random('sweep');
  const taken = new Set();
  const free = (c, r) => ![0, 1].some((a) => [0, 1].some((b) => taken.has(`${c + a},${r + b}`)));
  const claim = (c, r) => [0, 1].forEach((a) => [0, 1].forEach((b) => taken.add(`${c + a},${r + b}`)));
  const spot = () => {
    for (;;) {
      const [c, r] = [Math.floor(rng() * 40), Math.floor(rng() * (ROWS - 1))];
      if (free(c, r)) { claim(c, r); return [c, r]; }
    }
  };
  const scan = (c) => 2 + (c / 42) * 2.6;
  // Files worth keeping: scattered first, stacked at the end.
  for (let i = 0; i < 40; i++) {
    const [c, r] = [1 + (i % 8) * 3, 3 + Math.floor(i / 8) * 3];
    const [fc, fr] = spot();
    const [dx, dy] = [(fc - c) * pitch, (fr - r) * pitch];
    const out = card.leaves(at(c));
    const start = 0.3 + rng() * 0.9;
    const move = card.animate([
      [0, `opacity:0;transform:translate(${dx}px,${dy}px) scale(.2)`], [start, `opacity:0;transform:translate(${dx}px,${dy}px) scale(.2)`],
      [start + 0.2, `opacity:1;transform:translate(${dx}px,${dy}px)`], [scan(fc) + 0.2, `opacity:1;transform:translate(${dx}px,${dy}px)`],
      [scan(fc) + 1.1, 'opacity:1;transform:none'], ...card.ruffle(scan(fc) + 1.1, at(c)), [out, 'opacity:1;transform:none'],
      [out + 0.5, 'opacity:0;transform:translate(34px,-7px) scale(.3)'], [card.seconds, 'opacity:0;transform:translate(34px,-7px) scale(.3)'],
    ], 'ease-in-out');
    card.squares(cell(c, r, 2), 4 + Math.floor(rng() * 4), move);
  }
  // Junk only exists until the scan finds it.
  for (let i = 0; i < 54; i++) {
    const [c, r] = [Math.floor(rng() * 41), Math.floor(rng() * ROWS)];
    const [dx, dy] = [(48 + rng() * 5 - c) * pitch, (8 - r) * pitch];
    const start = 0.2 + rng();
    const hit = scan(c);
    const fly = card.animate([
      [0, 'opacity:0;transform:none'], [start, 'opacity:0;transform:none'], [start + 0.2, 'opacity:.9;transform:none'], [hit, 'opacity:.9;transform:none'],
      [hit + 0.45, `opacity:1;transform:translate(${Math.round(dx * 0.55)}px,${Math.round(dy - 34)}px)`],
      [hit + 0.9, `opacity:1;transform:translate(${Math.round(dx)}px,${Math.round(dy)}px)`],
      [hit + 1, `opacity:0;transform:translate(${Math.round(dx)}px,${Math.round(dy + 14)}px)`],
      [card.seconds, `opacity:0;transform:translate(${Math.round(dx)}px,${Math.round(dy + 14)}px)`],
    ]);
    put([[c, r]], 2 + Math.floor(rng() * 2), fly, 'opacity="0"');
  }
  // The scan line.
  const line = Array.from({ length: ROWS }, (_, r) => [0, r]);
  const reach = 42 * pitch;
  put(line, 7, card.animate([[0, 'opacity:0;transform:none'], [1.9, 'opacity:0;transform:none'], [2, 'opacity:1;transform:none'],
    [4.6, `opacity:1;transform:translateX(${reach}px)`], [4.8, `opacity:0;transform:translateX(${reach}px)`],
    [card.seconds, `opacity:0;transform:translateX(${reach}px)`]]), 'opacity="0"');
  // The bin, slowly filling.
  const bin = [];
  for (let r = 8; r < 17; r++) bin.push([46, r], [55, r]);
  for (let c = 46; c < 56; c++) bin.push([c, 17]);
  put(bin, 6, card.pop(0.2, at(50)));
  put([...Array.from({ length: 12 }, (_, i) => [45 + i, 6]), [49, 5], [50, 5], [51, 5], [52, 5]], 6, card.animate([
    [0, 'transform:none'], [2.1, 'transform:none'], [2.4, 'transform:translate(20px,-28px) rotate(14deg)'],
    [5.4, 'transform:translate(20px,-28px) rotate(14deg)'], [5.7, 'transform:none'], [card.seconds, 'transform:none']]));
  for (let r = 16; r > 11; r--) {
    for (let c = 47; c < 55; c++) {
      if (rng() < 0.16) continue;
      put([[c, r]], 2 + Math.floor(rng() * 2), card.pop(2.9 + (16 - r) * 0.45 + rng() * 0.3, at(c)));
    }
  }
}

/** BetaZalo: one chat window becomes four, each with its own person and its own conversation. */
function windows({ card, pitch, put, at }) {
  const people = [
    ['.5.', '555', '5.5'], ['555', '5.5', '555'], ['5.5', '.5.', '555'], ['555', '555', '.5.'],
  ];
  const chats = [
    [[0, 6, 7], [1, 5, 9], [0, 4, 11]], [[1, 7, 7], [0, 5, 9], [1, 6, 11]],
    [[0, 5, 7], [0, 7, 9], [1, 4, 11]], [[1, 4, 7], [1, 7, 9], [0, 6, 11]],
  ];
  for (let w = 3; w >= 0; w--) {
    const left = w * 15;
    const start = 0.4 + (w ? 0.9 + w * 0.35 : 0);
    const out = card.leaves(at(left + 6));
    const back = -left * pitch;
    const open = card.animate([
      [0, `opacity:0;transform:translateX(${back}px)`], [start, `opacity:0;transform:translateX(${back}px)`],
      [start + 0.1, `opacity:1;transform:translateX(${back}px)`], [start + 0.8, 'opacity:1;transform:none'],
      [out, 'opacity:1;transform:none'], [out + 0.5, 'opacity:0;transform:translate(34px,-7px)'],
      [card.seconds, 'opacity:0;transform:translate(34px,-7px)'],
    ], 'cubic-bezier(.2,.8,.2,1)');
    const frame = [];
    for (let c = 0; c < 13; c++) for (let r = 1; r < 18; r++) if (c === 0 || c === 12 || r === 17) frame.push([left + c, r]);
    const bar = Array.from({ length: 13 }, (_, c) => [left + c, 1]);
    const inside = [];
    for (let c = 1; c < 12; c++) for (let r = 2; r < 17; r++) inside.push([left + c, r]);
    card.add(`<g class="${open}">`);
    put(inside, card.theme.card);
    put(frame, 2);
    put(bar, 4 + (w % 2));
    put([[left + 10, 1], [left + 11, 1]], 7);
    card.add('</g>');
    put(glyph(people[w], left + 2, 3), 7, card.pop(start + 0.9, at(left)));
    put([[left + 6, 4], [left + 7, 4], [left + 8, 4], [left + 9, 4]], 3, card.pop(start + 1, at(left)));
    chats[w].forEach(([mine, len, row], i) => {
      const from = mine ? left + 11 - len : left + 2;
      const cells = Array.from({ length: len }, (_, c) => [from + c, row]);
      put(cells, mine ? 6 : 3, card.fade(start + 1.5 + i * 0.75 + w * 0.12, at(left), mine ? -14 : 14));
    });
    // The bot is typing.
    for (let d = 0; d < 3; d++) {
      const t = start + 4.2;
      put([[left + 2 + d * 2, 14]], 5, card.animate([
        [0, 'opacity:.25'], ...[0, 1, 2, 3, 4].filter((k) => t + k + 0.7 < out).flatMap((k) => [[t + k + d * 0.15, 'opacity:.25'], [t + k + d * 0.15 + 0.2, 'opacity:1'], [t + k + d * 0.15 + 0.4, 'opacity:.25']]),
        [out, 'opacity:.25'], [out + 0.4, 'opacity:0'], [out + 0.5, 'opacity:0'], [card.seconds, 'opacity:0']]));
    }
  }
}

/** TitanShop: orders from three channels meet on one belt and land on the right shelf. */
function orders({ card, x0, y0, pitch, cell, put, at }) {
  const rng = random('orders');
  const channels = [2, 8, 14];
  const icons = [['555', '5.5', '555'], ['.5.', '555', '.5.'], ['5.5', '555', '5.5']];
  channels.forEach((r, i) => {
    put(glyph(icons[i], 1, r), 7, card.pop(0.2 + i * 0.12, at(2)));
    const belt = Array.from({ length: 9 }, (_, c) => [6 + c * 2, r + 1]);
    belt.forEach(([c, row]) => put([[c, row]], 2, card.pop(0.4 + c * 0.03, at(c))));
  });
  const spine = Array.from({ length: 13 }, (_, i) => [24, 3 + i]);
  spine.forEach(([c, r]) => put([[c, r]], r === 3 || r === 9 || r === 15 ? 6 : 2, card.pop(0.9 + Math.abs(r - 9) * 0.03, at(c))));
  // Racks.
  const shelves = [5, 11, 17];
  shelves.forEach((r, i) => put(Array.from({ length: 28 }, (_, c) => [29 + c, r]), 4, card.fade(0.7 + i * 0.12, at(40), 30)));
  put([29, 56].flatMap((c) => Array.from({ length: 17 }, (_, r) => [c, r + 1])), 3, card.fade(0.6, at(40)));
  // Boxes: every one starts at a channel, passes the hub, then finds its shelf.
  const slots = [];
  shelves.forEach((shelf) => { for (let i = 0; i < 6; i++) if (rng() < 0.86) slots.push([31 + i * 4, shelf - 3]); });
  slots.sort(() => rng() - 0.5);
  slots.forEach(([c, r], i) => {
    const from = channels[i % 3];
    const start = 1.1 + i * 0.24;
    const out = card.leaves(at(c));
    const go = (col, row) => `translate(${(col - c) * pitch}px,${(row - r) * pitch}px)`;
    const move = card.animate([
      [0, `opacity:0;transform:${go(5, from)}`], [start, `opacity:0;transform:${go(5, from)}`], [start + 0.12, `opacity:1;transform:${go(6, from)}`],
      [start + 0.8, `opacity:1;transform:${go(23, from)}`], [start + 1.05, `opacity:1;transform:${go(24, r)}`],
      [start + 1.6, 'opacity:1;transform:none'], ...card.ruffle(start + 1.6, at(c)), [out, 'opacity:1;transform:none'],
      [out + 0.5, 'opacity:0;transform:translate(34px,-7px) scale(.3)'], [card.seconds, 'opacity:0;transform:translate(34px,-7px) scale(.3)'],
    ]);
    const shade = 3 + Math.floor(rng() * 5);
    card.add(`<g class="${move}">`);
    card.squares(cell(c, r, 3), shade);
    card.squares(square(x0 + (c + 1) * pitch + 1, y0 + r * pitch + 1, pitch - 4), shade > 5 ? 3 : 7);
    card.add('</g>');
  });
}

/** For any other project: a landscape grown from its name. */
function blocks({ card, put, at }, name) {
  const rng = random(name);
  let height = 5;
  for (let c = 0; c < COLS; c++) {
    height = Math.max(1, Math.min(ROWS - 3, height + Math.floor(rng() * 5) - 2));
    for (let k = 0; k < height; k++) {
      put([[c, ROWS - 1 - k]], Math.max(1, Math.min(7, 1 + Math.round((k / height) * 5 + rng()))), card.pop(0.3 + c * 0.03 + k * 0.05, at(c)));
    }
  }
}

const SCENES = { agents, sweep, windows, orders, blocks };

export function scene(card, project, x, y, pitch) {
  (SCENES[project.scene] ?? blocks)(stage(card, x, y, pitch), project.name);
}
