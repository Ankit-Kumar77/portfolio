export const profile = {
  name: "Ankit Kumar",
  title: "DevOps & SRE",
  roles: ["Infrastructure Automation", "Site Reliability", "Observability", "CI/CD Engineering"],
  timezone: "Asia/Kolkata",
  available: false,
  github: "https://github.com/Ankit-Kumar77",
  linkedIn: "https://www.linkedin.com/in/ankit-kumarrr/",
  email: "",
  booking: "",
  resume: "",
  portrait: "",
  location: "",
  introduction: "I’m Ankit. I work on DevOps and site reliability, from the checks that run before a release to the dashboards that tell me how it’s going.",
  bio: "I like starting with a question I can answer with a graph. When one Mac mini slows down, is it an issue with that machine or the whole fleet? I built a monitoring setup that lets me move from a fleet overview to a single host and look at CPU, memory and disk use.\n\nI also enjoy making the path to a release more predictable. With RepoGuard, I turned a set of repository checks into a Python tool that runs in Jenkins. My favourite part of this work is turning something I’ve had to figure out twice into a tool or a guide someone else can use.",
  interests: [
    { title: "Observability", description: "I collect host metrics with OpenTelemetry and use VictoriaMetrics and Grafana to explore them across machines." },
    { title: "Infrastructure automation", description: "I use Ansible to roll out the same monitoring setup across a fleet of Apple Silicon Macs." },
    { title: "Continuous integration", description: "I write Python checks and reusable Jenkins pipeline steps to catch repository issues before they reach a release." },
    { title: "Beyond infrastructure", description: "I’m also interested in full-stack development and machine learning. I’ve explored air quality prediction in Python notebooks." }
  ],
  education: [] as { title: string; school: string; dates: string; details?: string }[],
};

