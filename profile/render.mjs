// Draws every card in light and dark into profile/cards/ and writes README.md.
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import * as cards from './lib/cards.mjs';
import { cardsUrl } from './lib/images.mjs';
import { portrait } from './lib/portrait.mjs';
import { sampleData } from './lib/sample.mjs';
import { esc } from './lib/svg.mjs';

const root = new URL('./', import.meta.url);
const config = JSON.parse(await readFile(new URL('config.json', root), 'utf8'));
if (config.shortName.length > 8) throw new Error('shortName can have up to 8 letters.');

let data;
let sample = false;
try {
  data = JSON.parse(await readFile(new URL('data/github.json', root), 'utf8'));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
  data = sampleData();
  sample = true;
  console.log('No fetched data, so the number cards use sample data and say so.');
}

const face = await portrait(fileURLToPath(new URL(config.photo.file, root)), config.photo);
const base = cardsUrl(config.username);
const shared = { config, data, sample, face };
const links = config.links.map((l, index) => ({ ...l, index })).filter((l) => l.url);

// Each row of the README. A row with several cards sits side by side.
const layout = [
  [{ file: 'header', draw: cards.header, width: '100%' }],
  [{ file: 'about', draw: cards.about, width: '100%' }],
  [{ file: 'stack', draw: cards.stack, width: '100%' }],
  [{ file: 'stats', draw: cards.stats, width: '49%' }, { file: 'languages', draw: cards.languages, width: '49%' }],
  [{ file: 'streak', draw: cards.streak, width: '100%' }],
  [{ file: 'projects', draw: cards.projectsHeading, width: '100%' }],
  ...pairs(config.projects.map((p, index) => ({ file: `project-${index + 1}`, draw: cards.project, index, width: '49%', href: p.link }))),
  links.map((l) => ({ file: `link-${l.icon}`, draw: cards.link, index: l.index, width: '23%', href: l.url })),
  [{ file: 'footer', draw: cards.footer, width: '100%' }],
];

function pairs(list) {
  return list.flatMap((_, i) => (i % 2 ? [] : [list.slice(i, i + 2)]));
}

const out = new URL('cards/', root);
await mkdir(out, { recursive: true });
const written = new Set();
const rows = await Promise.all(layout.map(async (row) => {
  const images = await Promise.all(row.map(async ({ file, draw, index, width, href }) => {
    let alt;
    for (const [name, theme] of Object.entries(config.themes)) {
      const card = draw({ ...shared, theme, index });
      alt = card.label;
      await writeFile(new URL(`${file}-${name}.svg`, out), await card.render());
      written.add(`${file}-${name}.svg`);
    }
    const picture = `<picture><source media="(prefers-color-scheme: dark)" srcset="${base}${file}-dark.svg"><img width="${width}" src="${base}${file}-light.svg" alt="${esc(alt)}"></picture>`;
    return href ? `<a href="${esc(href)}">${picture}</a>` : picture;
  }));
  return `<p align="center">\n  ${images.join('\n  ')}\n</p>`;
}));

for (const file of await readdir(out)) if (!written.has(file)) await rm(new URL(file, out));
await writeFile(new URL('../README.md', root), `<!-- Written by profile/render.mjs. Edit profile/config.json, then run: npm run render -->\n\n${rows.join('\n\n')}\n`);
console.log(`Wrote ${written.size} cards and README.md.`);
