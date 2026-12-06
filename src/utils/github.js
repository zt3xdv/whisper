const CACHE = new Map();
const TTL = 3_600_000;

async function gh(path) {
  const key = `gh:${path}`;
  const hit = CACHE.get(key);
  if (hit && Date.now() < hit.expires) return hit.data;

  const res = await fetch(`https://api.github.com${path}`, {
    headers: { Accept: "application/vnd.github+json" }
  });
  if (!res.ok) throw new Error(`GitHub ${res.status}`);
  const data = await res.json();
  CACHE.set(key, { data, expires: Date.now() + TTL });
  return data;
}

export async function getAboutData() {
  const [repo, contributors] = await Promise.all([
    gh("/repos/zt3xdv/whisper"),
    gh("/repos/zt3xdv/whisper/contributors?per_page=100&anon=true")
  ]);
  return {
    description: repo.description,
    stars: repo.stargazers_count,
    forks: repo.forks_count,
    contributors: contributors.map(c => c.login)
  };
}