export const problemId = problem => `${problem.contestId}-${problem.index}`;
export const problemIdPattern = '[0-9]+-[A-Za-z][A-Za-z0-9]*';

export function problemUrl(id) {
  const [contest, index] = id.split('-');
  return new RegExp(`^${problemIdPattern}$`).test(id)
    ? `https://codeforces.com/problemset/problem/${contest}/${index.toUpperCase()}`
    : 'https://codeforces.com/problemset';
}
