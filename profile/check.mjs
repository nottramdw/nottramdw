// Checks that every card is valid, self-contained and drawable, and that README.md points at real files.
import { readFile, readdir } from 'node:fs/promises';
import sharp from 'sharp';

const cards = new URL('./cards/', import.meta.url);
const files = (await readdir(cards)).filter((f) => f.endsWith('.svg'));
const problems = [];
let total = 0;

await Promise.all(files.map(async (file) => {
  const svg = await readFile(new URL(file, cards), 'utf8');
  total += svg.length;
  const fail = (message) => problems.push(`${file}: ${message}`);
  try {
    const { info } = await sharp(Buffer.from(svg)).png().toBuffer({ resolveWithObject: true }); // strict XML parse, then a real draw
    if (!svg.includes(`width="${info.width}" height="${info.height}"`)) fail('drawn at the wrong size');
  } catch (error) { fail(`not a valid SVG (${error.message})`); }
  if (/<script|\son\w+=|<foreignObject/i.test(svg)) fail('contains a script');
  if (/(?:href|src)="|url\((?!#|data:)|@import/i.test(svg)) fail('loads something from outside the file');
  if (/NaN|undefined|Infinity/.test(svg.replace(/base64,[^)]+/g, ''))) fail('contains a broken number');
  if (!svg.includes('prefers-reduced-motion')) fail('ignores prefers-reduced-motion');
  if (svg.length > 500_000) fail(`too large (${Math.round(svg.length / 1024)} KB)`);
}));

const readme = await readFile(new URL('../README.md', import.meta.url), 'utf8');
const used = [...readme.matchAll(/profile\/cards\/([\w-]+\.svg)/g)].map((m) => m[1]);
if (/(?:src|srcset)="(?!https:\/\/cdn\.jsdelivr\.net\/gh\/[\w.-]+\/[\w.-]+@[0-9a-f]{40}\/profile\/cards\/)/.test(readme)) problems.push('README.md: an image is not pinned to a commit on jsDelivr');
for (const file of used) if (!files.includes(file)) problems.push(`README.md: ${file} is missing`);
for (const file of files) if (!used.includes(file)) problems.push(`${file}: not used in README.md`);
for (const [tag] of readme.matchAll(/<img[^>]*>/g)) if (!/alt="[^"]+"/.test(tag)) problems.push(`README.md: no alt text on ${tag}`);

if (!files.length) problems.push('No cards found. Run npm run render first.');
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`${files.length} cards are valid (${Math.round(total / 1024)} KB in total).`);
