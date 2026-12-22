// Reads public GitHub numbers into profile/data/github.json.
// If anything fails, the last good numbers stay in place.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const at = (p) => new URL(p, import.meta.url);
const { login } = JSON.parse(readFileSync(at('config.json'), 'utf8'));
const token = process.env.GITHUB_TOKEN;

if (!token) {
  console.log('No GITHUB_TOKEN set. Keeping the saved numbers.');
  process.exit(0);
}

const query = `query($login: String!, $prs: String!, $issues: String!) {
  user(login: $login) {
    contributionsCollection {
      totalCommitContributions
      contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } }
    }
    repositories(first: 100, ownerAffiliations: OWNER, privacy: PUBLIC, isFork: false) {
      totalCount
      nodes { name stargazerCount releases(first: 1, orderBy: { field: CREATED_AT, direction: DESC }) { nodes { tagName publishedAt url isDraft } } languages(first: 20) { edges { size node { name } } } }
    }
  }
  prs: search(query: $prs, type: ISSUE) { issueCount }
  issues: search(query: $issues, type: ISSUE) { issueCount }
}`;

try {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { authorization: `bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ query, variables: { login, prs: `author:${login} is:pr is:public`, issues: `author:${login} is:issue is:public` } }),
    signal: AbortSignal.timeout(30000),
  });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(JSON.stringify(json.errors ?? json).slice(0, 400));

  const { user, prs, issues } = json.data;
  const cal = user.contributionsCollection.contributionCalendar;
  const languages = {};
  for (const repo of user.repositories.nodes) {
    if (repo.name === login) continue; // the profile repo is not a project
    for (const e of repo.languages.edges) languages[e.node.name] = (languages[e.node.name] ?? 0) + e.size;
  }
  const data = {
    contributions: cal.totalContributions,
    commits: user.contributionsCollection.totalCommitContributions,
    prs: prs.issueCount,
    issues: issues.issueCount,
    repos: user.repositories.totalCount,
    stars: user.repositories.nodes.reduce((n, r) => n + r.stargazerCount, 0),
    repoStars: Object.fromEntries(user.repositories.nodes.map((r) => [r.name, r.stargazerCount])),
    languages: Object.fromEntries(Object.entries(languages).sort((a, b) => b[1] - a[1])),
    releases: user.repositories.nodes
      .flatMap((r) => r.releases.nodes.filter((x) => x.publishedAt && !x.isDraft).map((x) => ({ repo: r.name, tag: x.tagName, date: x.publishedAt.slice(0, 10), url: x.url })))
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 3),
    weeks: cal.weeks.map((w) => w.contributionDays.map((d) => [d.date, d.contributionCount])),
  };
  mkdirSync(at('data/'), { recursive: true });
  writeFileSync(at('data/github.json'), JSON.stringify(data) + '\n');
  console.log(`Saved: ${data.contributions} contributions, ${data.repos} repos, ${data.stars} stars.`);
} catch (err) {
  console.log(`::warning::Could not refresh the numbers, keeping the saved ones. ${err.message}`);
}
