export const profile = {
  name: "Ankit Kumar",
  title: "DevOps & SRE",
  roles: ["Cloud Automation", "Full-Stack Development", "Site Reliability", "Machine Learning"],
  timezone: "Asia/Kolkata",
  available: false,
  github: "https://github.com/Ankit-Kumar77",
  linkedIn: "https://www.linkedin.com/in/ankit-kumarrr/",
  email: "",
  booking: "",
  resume: "",
  portrait: "",
  location: "",
  introduction: "I work in DevOps and site reliability. I love writing code, especially when it helps someone understand a tricky idea or saves them a few steps every day.",
  bio: "Give bubble sort and quicksort the same list and you’ll get the same answer. Slow them down and you’ll see two very different ways of getting there. That’s why I built a sorting visualizer. It’s also how I like to learn. I build something small, change one thing and see what happens.\n\nTeaching is part of the fun for me. Writing a guide often brings me back to the exact step that had me stuck. If I can explain why it works and give someone a way to try it on their own machine, that’s a good day.",
  interests: [
    { title: "Full-stack development", description: "I like working on both sides of a feature. On this site, that means everything from the comment box you type in to the code that keeps a comment private until it’s approved.", link: "/blog/", label: "Read the blog" },
    { title: "DevOps & reliability", description: "When I keep checking the same things by hand, I start thinking about automation. I built RepoGuard to flag missing test folders and documentation during a Jenkins build.", link: "https://github.com/Ankit-Kumar77/RepoGuard", label: "Explore RepoGuard" },
    { title: "Machine learning", description: "I built an app that estimates air quality from sensor readings. My favourite part is changing one input at a time to see how the model responds.", link: "https://github.com/Ankit-Kumar77/AQI-Prediction", label: "Explore the air quality app" },
    { title: "Teaching through code", description: "I like giving people room to experiment. In my visualizer, you can start with five bars, work out what the algorithm will do next, then try it with a hundred.", link: "https://github.com/Ankit-Kumar77/Sort-Visualizer", label: "Explore the visualizer" }
  ],
  education: [] as { title: string; school: string; dates: string; details?: string }[],
};

