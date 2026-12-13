export const skills = [
  { group: "Languages", items: ["Java", "Python", "JavaScript", "TypeScript"] },
  { group: "Cloud & infrastructure", items: ["AWS", "Docker", "Cloudflare Workers"] },
  { group: "Full-stack development", items: ["React", "Node.js", "PostgreSQL"] },
  { group: "Machine learning", items: ["scikit-learn", "pandas", "NumPy"] },
  { group: "DevOps & CI/CD", items: ["Git", "Jenkins", "Ansible"] },
  { group: "Observability", items: ["Grafana", "OpenTelemetry", "VictoriaMetrics"] },
];

type Project = {
  name: string;
  summary: string;
  tools: string[];
  source?: string;
  live?: string;
  image?: string;
};

export const projects: Project[] = [
  {
    name: "Mac mini observability",
    summary: "I automated the rollout of OpenTelemetry collectors on Apple Silicon Macs. Two Grafana dashboards take me from a fleet overview to CPU, memory and disk activity on a single host.",
    tools: ["Ansible", "OpenTelemetry", "VictoriaMetrics", "Grafana"],
    source: "https://github.com/Ankit-Kumar77/MacOS_observability_fleet",
  },
  {
    name: "RepoGuard",
    summary: "A Python tool that checks a repository’s structure, documentation and test directories. A Jenkins pipeline turns the results into a quality score for each build.",
    tools: ["Python", "Jenkins", "Git"],
    source: "https://github.com/Ankit-Kumar77/RepoGuard",
  },
  {
    name: "VictoriaMetrics setup guide",
    summary: "A walkthrough for anyone setting up a monitoring stack for the first time. It uses Docker Compose so readers can follow along on their own machine.",
    tools: ["VictoriaMetrics", "Docker Compose"],
    source: "https://github.com/Ankit-Kumar77/victoria_metrics-stack-tutorial",
  },
  {
    name: "Personal portfolio",
    summary: "This site brings my projects and writing together, with a landscape drawn in the browser and a soundtrack you can turn on.",
    tools: ["Astro", "TypeScript", "Tailwind CSS"],
    source: "https://github.com/Ankit-Kumar77/portfolio",
    live: "/#hero",
  }
];
