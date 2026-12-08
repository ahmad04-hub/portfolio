// Skill tiles: category + icon. Names are in src/i18n/*.json (skills.items).
export type SkillCat = 'security' | 'programming' | 'web' | 'cloud' | 'testing' | 'ai';

export const skillCats: SkillCat[] = ['security', 'programming', 'web', 'cloud', 'testing', 'ai'];

export const skills: { id: string; cat: SkillCat; icon: string }[] = [
  { id: 'appsec', cat: 'security', icon: 'lucide:ShieldCheck' },
  { id: 'sdlc', cat: 'security', icon: 'lucide:Workflow' },
  { id: 'authn', cat: 'security', icon: 'lucide:KeyRound' },
  { id: 'rbac', cat: 'security', icon: 'lucide:Users' },
  { id: 'netseg', cat: 'security', icon: 'lucide:Network' },
  { id: 'secrets', cat: 'security', icon: 'lucide:LockKeyhole' },
  { id: 'wireshark', cat: 'security', icon: 'si:siWireshark' },

  { id: 'python', cat: 'programming', icon: 'si:siPython' },
  { id: 'typescript', cat: 'programming', icon: 'si:siTypescript' },
  { id: 'javascript', cat: 'programming', icon: 'si:siJavascript' },
  { id: 'java', cat: 'programming', icon: 'si:siOpenjdk' },
  { id: 'sql', cat: 'programming', icon: 'lucide:Database' },
  { id: 'r', cat: 'programming', icon: 'si:siR' },

  { id: 'react', cat: 'web', icon: 'si:siReact' },
  { id: 'fastapi', cat: 'web', icon: 'si:siFastapi' },
  { id: 'rest', cat: 'web', icon: 'lucide:Webhook' },
  { id: 'sqlalchemy', cat: 'web', icon: 'si:siSqlalchemy' },
  { id: 'tanstack', cat: 'web', icon: 'si:siReactquery' },
  { id: 'tailwind', cat: 'web', icon: 'si:siTailwindcss' },
  { id: 'javafx', cat: 'web', icon: 'lucide:AppWindow' },
  { id: 'postgres', cat: 'web', icon: 'si:siPostgresql' },
  { id: 'mysql', cat: 'web', icon: 'si:siMysql' },

  { id: 'aws', cat: 'cloud', icon: 'lucide:Cloud' },
  { id: 'nginx', cat: 'cloud', icon: 'si:siNginx' },
  { id: 'docker', cat: 'cloud', icon: 'si:siDocker' },
  { id: 'git', cat: 'cloud', icon: 'si:siGit' },
  { id: 'gha', cat: 'cloud', icon: 'si:siGithubactions' },
  { id: 'cicd', cat: 'cloud', icon: 'lucide:RefreshCcw' },

  { id: 'pytest', cat: 'testing', icon: 'si:siPytest' },
  { id: 'postman', cat: 'testing', icon: 'si:siPostman' },
  { id: 'unittest', cat: 'testing', icon: 'lucide:TestTube' },
  { id: 'vv', cat: 'testing', icon: 'lucide:CheckCheck' },
  { id: 'agile', cat: 'testing', icon: 'lucide:Kanban' },
  { id: 'review', cat: 'testing', icon: 'lucide:GitPullRequest' },
  { id: 'oop', cat: 'testing', icon: 'lucide:Boxes' },
  { id: 'mvc', cat: 'testing', icon: 'lucide:Layers' },

  { id: 'rag', cat: 'ai', icon: 'lucide:FileSearch' },
  { id: 'embeddings', cat: 'ai', icon: 'lucide:ChartScatter' },
  { id: 'semantic', cat: 'ai', icon: 'lucide:Search' },
  { id: 'ocr', cat: 'ai', icon: 'lucide:ScanText' },
  { id: 'ml', cat: 'ai', icon: 'lucide:Brain' },
];
