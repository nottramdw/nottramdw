// Turns a photo with a plain background into a 40x40 grid of shades, 0 (background) to 7.
import sharp from 'sharp';
import { clamp, smooth } from './svg.mjs';

const GRID = 40;
const PER = 8; // samples per grid square, each way

export async function portrait(file, { crop, faceCentre }) {
  const side = GRID * PER;
  const { data } = await sharp(file)
    .extract({ left: crop.left, top: crop.top, width: crop.size, height: crop.size })
    .resize(side, side).flatten({ background: '#fff' }).greyscale().raw()
    .toBuffer({ resolveWithObject: true });

  // Flood in from the top and the sides through near-white pixels to find the background.
  const background = new Uint8Array(side * side);
  const queue = [];
  const visit = (x, y) => {
    const i = y * side + x;
    if (x < 0 || y < 0 || x >= side || y >= side || background[i] || data[i] < 226) return;
    background[i] = 1;
    queue.push([x, y]);
  };
  for (let i = 0; i < side; i++) { visit(i, 0); visit(0, i); visit(side - 1, i); }
  while (queue.length) {
    const [x, y] = queue.pop();
    visit(x + 1, y); visit(x - 1, y); visit(x, y + 1); visit(x, y - 1);
  }

  const cells = [];
  for (let r = 0; r < GRID; r++) {
    for (let c = 0; c < GRID; c++) {
      let sum = 0;
      let count = 0;
      for (let y = 0; y < PER; y++) {
        for (let x = 0; x < PER; x++) {
          const i = (r * PER + y) * side + c * PER + x;
          if (!background[i]) { sum += data[i]; count++; }
        }
      }
      cells.push(count > (PER * PER) / 2 ? sum / count : null);
    }
  }

  const lit = cells.filter((v) => v !== null).sort((a, b) => a - b);
  const [low, high] = [lit[Math.floor(lit.length * 0.04)], lit[Math.floor(lit.length * 0.97)]];
  const at = (c, r) => (c < 0 || r < 0 || c >= GRID || r >= GRID ? null : cells[r * GRID + c]);

  return cells.map((v, i) => {
    if (v === null) return 0;
    const [c, r] = [i % GRID, Math.floor(i / GRID)];
    // Sharpen against the neighbours so eyes, nose and mouth survive at this size.
    const near = [at(c - 1, r), at(c + 1, r), at(c, r - 1), at(c, r + 1)].filter((x) => x !== null);
    const mean = near.reduce((a, b) => a + b, 0) / (near.length || 1);
    const tone = clamp((v + (v - mean) * 0.9 - low) / (high - low));
    // One lamp, from the left. The other half of the face stays in the dark.
    const x = (c + 0.5) / GRID;
    const lamp = 1 - smooth(faceCentre - 0.06, faceCentre + 0.16, x) * 0.8;
    const rim = at(c + 1, r) === null && c > GRID / 2 && r > 2 ? 0.22 : 0;
    return Math.max(1, Math.round(clamp(tone ** 1.15 * lamp + rim) * 7));
  });
}
