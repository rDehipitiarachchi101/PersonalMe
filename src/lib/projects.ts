import { getCollection } from 'astro:content';

// One order for the whole site, so the list and each page's "Next project" agree:
// finished before in-progress, then newest first.
export async function getSortedProjects() {
  return (await getCollection('projects')).sort(
    (a, b) =>
      Number(a.data.status === 'in-progress') - Number(b.data.status === 'in-progress') ||
      b.data.date.getTime() - a.data.date.getTime(),
  );
}
