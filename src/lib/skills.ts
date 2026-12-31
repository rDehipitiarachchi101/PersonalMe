import { getSortedProjects } from './projects';
import { skills, toolsBehind } from '../data/skills';

export interface ProjectLink {
  id: string;
  title: string;
  /** The first screenshot from the project's card, if it has one */
  shot?: { src: string; width: number; height: number };
}

/** Which projects used each skill, going by the tools each project lists */
export async function projectsBySkill() {
  const projects = await getSortedProjects();
  const allTools = new Set(projects.flatMap((project) => project.data.tools));

  // Fail the build on a tool name no project lists any more, instead of losing the link quietly
  for (const [skill, tools] of Object.entries(toolsBehind)) {
    const missing = tools.find((tool) => !allTools.has(tool));
    if (missing) throw new Error(`Skill "${skill}" counts an unknown project tool "${missing}"`);
  }

  const used = new Map<string, ProjectLink[]>();
  for (const skill of skills.flatMap((group) => group.skills)) {
    const names = [skill, ...(toolsBehind[skill] ?? [])];
    const matches = projects.filter((project) =>
      project.data.tools.some((tool) => names.includes(tool)),
    );
    if (matches.length > 0) {
      used.set(
        skill,
        matches.map(({ id, data }) => ({
          id,
          title: data.title,
          shot: data.screenshots.find((shot) => shot.card),
        })),
      );
    }
  }
  return used;
}
