// Where README.md loads the cards from: jsDelivr, pinned to the commit that last changed them.
// GitHub's own raw host sometimes runs out of connections and leaves broken images. Pinning means
// new cards never wait for a cache to expire.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export function cardsUrl(username) {
  const commit = execFileSync('git', ['log', '-1', '--format=%H', '--', 'profile/cards'], {
    cwd: fileURLToPath(new URL('../../', import.meta.url)), encoding: 'utf8',
  }).trim();
  return `https://cdn.jsdelivr.net/gh/${username}/${username}@${commit || 'main'}/profile/cards/`;
}

export const CARDS_URL = /https:\/\/cdn\.jsdelivr\.net\/gh\/[^"\s]+?\/profile\/cards\//g;
