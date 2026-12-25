// Run after the cards are pushed: points README.md at that commit, once jsDelivr serves every card.
import { readFile, writeFile } from 'node:fs/promises';
import { CARDS_URL, cardsUrl } from './lib/images.mjs';

const { username } = JSON.parse(await readFile(new URL('config.json', import.meta.url), 'utf8'));
const file = new URL('../README.md', import.meta.url);
const base = cardsUrl(username);
const readme = (await readFile(file, 'utf8')).replace(CARDS_URL, base);
const urls = [...new Set([...readme.matchAll(/(?:src|srcset)="([^"]+\.svg)"/g)].map((m) => m[1]))];

async function served(url) {
  for (let attempt = 1; ; attempt++) {
    const problem = await fetch(url, { signal: AbortSignal.timeout(10_000) }).then(
      async (res) => ((await res.text()).includes('<svg') && res.ok ? null : `status ${res.status}`), (error) => error.message);
    if (!problem) return null;
    if (attempt === 5) return `${url}: ${problem}`;
    await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
  }
}

const problems = (await Promise.all(urls.map(served))).filter(Boolean);
if (!urls.length || problems.length) {
  console.error(`README.md was left as it was, because jsDelivr does not serve every card.\n${problems.join('\n')}`);
  process.exit(1);
}
await writeFile(file, readme);
console.log(`README.md loads ${urls.length} cards from ${base}`);
