// Start with the tools and the project that visitors can see on this site.
export const skills = [
  { group: "Languages", items: ["TypeScript", "HTML", "CSS"] },
  { group: "Frontend", items: ["Astro", "Tailwind CSS"] },
  { group: "Tools", items: ["Git", "GitHub", "npm"] },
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
    name: "Personal portfolio",
    summary: "This site brings my projects and writing together, with a landscape drawn in the browser and a soundtrack you can turn on.",
    tools: ["Astro", "TypeScript", "Tailwind CSS"],
    source: "https://github.com/Ankit-Kumar77/portfolio",
    live: "/#hero",
  }
];
