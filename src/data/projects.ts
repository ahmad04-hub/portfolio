// Non-text project data. Titles, descriptions and bullets are in src/i18n/*.json.
export type Category = 'security' | 'cloud' | 'web' | 'data';
export type Preview = 'private' | 'screenshot' | 'aws-ha' | 'aws-static' | 'mvc' | 'metrics';

export interface Project {
  id: 'idms' | 'wordpress' | 'staticsite' | 'perfume' | 'carrental' | 'breastcancer';
  categories: Category[];
  tech: string[];
  github?: string;
  live?: string;
  privateRepo?: boolean;
  preview: Preview;
  /** Text shown in the mockup's URL bar */
  url?: string;
}

export const projects: Project[] = [
  {
    id: 'idms',
    categories: ['security', 'web', 'data'],
    tech: ['React', 'TypeScript', 'TanStack Query', 'FastAPI', 'PostgreSQL', 'Docker', 'RAG'],
    privateRepo: true,
    preview: 'private',
  },
  {
    id: 'wordpress',
    categories: ['cloud', 'security'],
    tech: ['AWS VPC', 'EC2', 'ALB', 'Aurora MySQL', 'Nginx'],
    github: 'https://github.com/ahmad04-hub/aws-wordpress-high-availability',
    preview: 'aws-ha',
    url: 'github.com/ahmad04-hub/aws-wordpress-high-availability',
  },
  {
    id: 'staticsite',
    categories: ['cloud', 'security'],
    tech: ['S3', 'GitHub Actions', 'EC2', 'ALB', 'CI/CD'],
    github: 'https://github.com/ahmad04-hub/aws-s3-static-site',
    preview: 'aws-static',
    url: 'github.com/ahmad04-hub/aws-s3-static-site',
  },
  {
    id: 'perfume',
    categories: ['web'],
    tech: ['HTML', 'CSS', 'JavaScript', 'Bootstrap', 'GitHub Actions'],
    github: 'https://github.com/ahmad04-hub/Perfume-Palace',
    live: 'https://ahmad04-hub.github.io/Perfume-Palace/',
    preview: 'screenshot',
    url: 'ahmad04-hub.github.io/Perfume-Palace',
  },
  {
    id: 'carrental',
    categories: ['web'],
    tech: ['Java', 'JavaFX', 'MySQL', 'JDBC', 'MVC'],
    github: 'https://github.com/ahmad04-hub/Car-Rental-Management-System',
    preview: 'mvc',
    url: 'github.com/ahmad04-hub/Car-Rental-Management-System',
  },
  {
    id: 'breastcancer',
    categories: ['data'],
    tech: ['R', 'Machine Learning', 'Logistic Regression', 'KNN'],
    github: 'https://github.com/ahmad04-hub/breast-cancer-classification-r',
    preview: 'metrics',
    url: 'github.com/ahmad04-hub/breast-cancer-classification-r',
  },
];
