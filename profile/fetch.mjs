// Reads GitHub data for the user in config.json and saves profile/data/github.json.
//
// Private repos only show up for the user's own token (locally: gh auth token). Their totals, never
// their names, are kept in profile/totals.json, because the token GitHub Actions gets cannot see them.
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const root = new URL('./', import.meta.url);
const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log('No GITHUB_TOKEN set, so nothing was fetched. Cards without data will be labelled "Sample data".');
  process.exit(0);
}

const { username: login, includePrivate, alsoMe = [] } = JSON.parse(await readFile(new URL('config.json', root), 'utf8'));

async function gql(query, variables) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { authorization: `bearer ${token}`, 'content-type': 'application/json', 'user-agent': 'profile-cards' },
    body: JSON.stringify({ query, variables }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.errors) {
    throw new Error(`GitHub API ${res.status}: ${body.errors?.map((e) => e.message).join('; ') ?? body.message ?? 'no details'}`);
  }
  return body.data;
}

/** Runs work over a list, a few at a time. */
async function each(list, work, atOnce = 10) {
  const queue = [...list];
  await Promise.all(Array.from({ length: atOnce }, async () => {
    while (queue.length) await work(queue.shift());
  }));
}

/** Repos this token can reach. The Actions token belongs to no user, so it gets none. */
async function reachable() {
  const found = [];
  for (let page = 1; ; page++) {
    const res = await fetch(`https://api.github.com/user/repos?per_page=100&page=${page}`, {
      headers: { authorization: `bearer ${token}`, 'user-agent': 'profile-cards' },
    });
    if (res.status === 401 || res.status === 403) return [];
    if (!res.ok) throw new Error(`GitHub API ${res.status} while listing repos`);
    const list = await res.json();
    found.push(...list);
    if (list.length < 100) return found;
  }
}

const mine = includePrivate ? await reachable() : [];
const full = mine.some((r) => r.private && r.owner.login === login);
const only = full ? '' : ' is:public';

const { user, prs, merged, issues } = await gql(`
  query ($login: String!, $prs: String!, $merged: String!, $issues: String!) {
    user(login: $login) {
      id
      followers { totalCount }
      contributionsCollection {
        contributionYears
        contributionCalendar {
          totalContributions
          weeks { contributionDays { date contributionCount contributionLevel } }
        }
      }
    }
    prs: search(type: ISSUE, query: $prs) { issueCount }
    merged: search(type: ISSUE, query: $merged) { issueCount }
    issues: search(type: ISSUE, query: $issues) { issueCount }
  }`, {
  login,
  prs: `author:${login} is:pr${only}`,
  merged: `author:${login} is:pr is:merged${only}`,
  issues: `author:${login} is:issue${only}`,
});
if (!user) throw new Error(`GitHub user "${login}" was not found.`);

const repos = [];
for (let after = null; ;) {
  const page = (await gql(`
    query ($login: String!, $after: String) {
      user(login: $login) {
        repositories(first: 100, after: $after, ownerAffiliations: OWNER, isFork: false) {
          pageInfo { hasNextPage endCursor }
          nodes {
            name nameWithOwner isPrivate stargazerCount
            releases { totalCount }
            languages(first: 50) { edges { size node { name } } }
          }
        }
      }
    }`, { login, after })).user.repositories;
  repos.push(...page.nodes.filter((r) => full || !r.isPrivate));
  if (!page.pageInfo.hasNextPage) break;
  after = page.pageInfo.endCursor;
}

// Commits are counted by hash, so a commit that lives in two repos counts once.
// alsoMe lists author names used on machines whose email was never linked to the GitHub account.
const places = new Set([...repos.map((r) => r.nameWithOwner), ...(full ? mine.map((r) => r.full_name) : [])]);
await each(user.contributionsCollection.contributionYears, async (year) => {
  const { commitContributionsByRepository } = (await gql(`
    query ($login: String!, $from: DateTime!, $to: DateTime!) {
      user(login: $login) {
        contributionsCollection(from: $from, to: $to) {
          commitContributionsByRepository(maxRepositories: 100) { repository { nameWithOwner isPrivate } }
        }
      }
    }`, { login, from: `${year}-01-01T00:00:00Z`, to: `${year}-12-31T23:59:59Z` })).user.contributionsCollection;
  for (const { repository: r } of commitContributionsByRepository) if (full || !r.isPrivate) places.add(r.nameWithOwner);
});
const hashes = new Set();
await each(places, async (place) => {
  const [owner, name] = place.split('/');
  for (let after = null; ;) {
    const { repository } = await gql(`
      query ($owner: String!, $name: String!, $author: CommitAuthor, $after: String) {
        repository(owner: $owner, name: $name) {
          defaultBranchRef { target { ... on Commit {
            history(first: 100, after: $after, author: $author) { pageInfo { hasNextPage endCursor } nodes { oid author { name user { login } } } }
          } } }
        }
      }`, { owner, name, author: alsoMe.length ? null : { id: user.id }, after });
    const history = repository?.defaultBranchRef?.target?.history;
    for (const { oid, author } of history?.nodes ?? []) {
      if (author.user ? author.user.login === login : alsoMe.includes(author.name)) hashes.add(oid);
    }
    if (!history?.pageInfo.hasNextPage) break;
    after = history.pageInfo.endCursor;
  }
});

const languages = {};
for (const repo of repos) {
  if (repo.isPrivate || repo.name.toLowerCase() === login.toLowerCase()) continue; // languages stay public; this profile repo is left out
  for (const { size, node } of repo.languages.edges) languages[node.name] = (languages[node.name] ?? 0) + size;
}

const sum = (key) => repos.reduce((total, repo) => total + key(repo), 0);
const { contributionCalendar } = user.contributionsCollection;
let totals = {
  commits: hashes.size,
  prs: prs.issueCount,
  merged: merged.issueCount,
  issues: issues.issueCount,
  stars: sum((r) => r.stargazerCount),
  repos: repos.length,
  releases: sum((r) => r.releases.totalCount),
};
let asOf = null;
if (includePrivate) {
  const file = new URL('totals.json', root);
  const saved = await readFile(file, 'utf8').then(JSON.parse, (error) => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  if (!full && saved) {
    ({ asOf, ...totals } = saved);
  } else if (full && Object.keys(totals).some((k) => totals[k] !== saved?.[k])) {
    await writeFile(file, `${JSON.stringify({ asOf: new Date().toISOString().slice(0, 10), ...totals }, null, 2)}\n`);
  }
}
const data = {
  ...totals,
  withPrivate: full || Boolean(asOf),
  asOf,
  followers: user.followers.totalCount,
  languages,
  calendar: {
    total: contributionCalendar.totalContributions,
    weeks: contributionCalendar.weeks.map((w) => w.contributionDays.map((d) => ({
      date: d.date,
      count: d.contributionCount,
      level: ['NONE', 'FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE'].indexOf(d.contributionLevel),
    }))),
  },
};

await mkdir(new URL('data/', root), { recursive: true });
await writeFile(new URL('data/github.json', root), `${JSON.stringify(data, null, 2)}\n`);
console.log(`Saved profile/data/github.json: ${data.commits} commits, ${data.prs} PRs (${data.merged} merged), ${data.repos} repos${asOf ? `, saved ${asOf}` : full ? ', private included' : ', public only'}; ${data.calendar.total} contributions in the last year.`);
