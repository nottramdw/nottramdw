// Stand-in numbers for when nothing has been fetched. Cards that use them say "Sample data".
import { random } from './svg.mjs';

export function sampleData() {
  const rng = random('sample');
  const start = Date.UTC(2025, 0, 5);
  const weeks = Array.from({ length: 53 }, (_, w) => Array.from({ length: 7 }, (_, d) => {
    const level = Math.max(0, Math.floor(rng() * 7) - 2);
    return { date: new Date(start + (w * 7 + d) * 864e5).toISOString().slice(0, 10), count: level * 2, level };
  }));
  return {
    commits: 128, prs: 12, merged: 10, issues: 7, stars: 24, repos: 9, releases: 3, followers: 10,
    languages: { TypeScript: 52, Rust: 24, Python: 14, CSS: 6, HTML: 4 },
    calendar: { total: weeks.flat().reduce((s, d) => s + d.count, 0), weeks },
  };
}
