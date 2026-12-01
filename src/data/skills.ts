// One skills list for the whole site: the tools I use most, not every tool I've
// touched. One-off tools stay on the project pages. Adding a skill is one line.

export interface SkillGroup {
  name: string;
  skills: string[];
}

export const skills: SkillGroup[] = [
  {
    name: 'Languages',
    skills: ['Python', 'Java', 'C++', 'JavaScript', 'TypeScript', 'Swift', 'SQL'],
  },
  {
    name: 'Front end & mobile',
    skills: ['React', 'Next.js', 'SwiftUI', 'Tailwind CSS'],
  },
  {
    name: 'Back end & data',
    skills: ['Node.js', 'Spring Boot', 'REST APIs', 'PostgreSQL', 'MySQL', 'Supabase'],
  },
  {
    name: 'AI, vision & embedded',
    skills: [
      'ARKit',
      'MediaPipe',
      'Claude API',
      'pandas',
      'NumPy',
      'ESP32-S3 (C++)',
      'IMU sensor fusion',
    ],
  },
  {
    name: 'Tools',
    skills: ['Git', 'GitHub Actions', 'CI/CD', 'Docker', 'Automated testing'],
  },
  {
    name: 'Certification',
    skills: ['AWS Certified Cloud Practitioner'],
  },
];
