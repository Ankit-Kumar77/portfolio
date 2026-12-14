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
    name: "AI Labtest",
    summary: "I built a local Kubernetes lab to see how well AI can explain an incident. The OpenSRE dashboard brings logs, metrics and traces together so I can check the evidence behind each diagnosis.",
    tools: ["Kubernetes", "OpenSRE", "React"],
    source: "https://github.com/Ankit-Kumar77/AI_labtest",
  },
  {
    name: "Mac mini Observability",
    summary: "When a Mac slows down, is it just that machine? I automated monitoring across a fleet of Mac minis so I can compare hosts and zoom in on one machine’s CPU, memory and disk usage.",
    tools: ["Ansible", "OpenTelemetry", "VictoriaMetrics", "Grafana"],
    source: "https://github.com/Ankit-Kumar77/MacOS_observability_fleet",
  },
  {
    name: "Sorting Visualizer",
    summary: "Watch five sorting algorithms rearrange a row of bars. Slow the animation down to follow each step, or add more bars to see how the algorithms handle a bigger list.",
    tools: ["JavaScript", "HTML", "CSS"],
    source: "https://github.com/Ankit-Kumar77/Sort-Visualizer",
  },
  {
    name: "Lingra",
    summary: "A language exchange app for practising with other people. Start with a text chat, then switch to a video call when you’re ready to try saying it out loud.",
    tools: ["React", "Express", "MongoDB", "Stream"],
    source: "https://github.com/Ankit-Kumar77/Lingra",
  }
];
