# Ankit Kumar · Portfolio

A personal website and Markdown blog built with Astro, TypeScript and Tailwind CSS. The landscape is drawn with SVG, the rain runs on Canvas, and the optional soundtrack uses the Web Audio API.

## Run locally

Use Node.js 24 and npm. From the repository root, run the following commands.

```sh
cd portfolio
npm ci
npm run dev
```

Open the local address printed by Astro. Run `npm run build` to generate the static site in `portfolio/dist` and `npm run preview` to serve that build.

## Make it yours

| Content | Where to edit |
| --- | --- |
| Name, rotating roles, location, time zone and availability | [profile.ts](portfolio/src/data/profile.ts) |
| Introduction, biography, interests and education | [profile.ts](portfolio/src/data/profile.ts) |
| Grouped skills, project images, demos and repositories | [work.ts](portfolio/src/data/work.ts) |
| Images and résumé PDF | [public](portfolio/public) |
| Blog posts | [posts](portfolio/src/posts) |
| Colours, typography and breakpoints | [global.css](portfolio/src/styles/global.css) |

Put a portrait and résumé in `portfolio/public`, then set `portrait` to `/portrait.webp` and `resume` to `/resume.pdf` if those are the file names. Empty optional fields hide the corresponding sections or links.

### Publish a post

1. Copy [template.md](portfolio/src/posts/template.md) to a file such as `portfolio/src/posts/my-first-post.md`. The file name becomes the article URL under `/blog/`.
2. Fill in the title, description, date, tags and Markdown body. An optional `cover` points to an image such as `/images/cover.webp` in the public folder.
3. Set `draft` to `false` to include it in the blog and RSS feed. Drafts committed to this public repository are still visible on GitHub.
4. Commit the file and rebuild the site. The blog orders published articles by date and estimates reading time automatically.

### Enable contact and booking

Add a public email address in the profile to open messages in the visitor’s email app. For direct delivery, set `PUBLIC_FORM_ENDPOINT` to a public form endpoint that accepts form data and returns an HTTP success status on delivery. Keep private keys out of public settings. Add a scheduling URL in `booking` to display the call link.

### Deploy

Use `portfolio` as the build root, `npm run build` as the build command and `dist` as the output directory. Set the build environment variable `SITE_URL` to the deployed origin for absolute feed links, canonical URLs and the XML sitemap.

## Credits

The layout and interactions draw inspiration from [Raj Tiwari’s portfolio](https://rajtiwari.xyz/). Fonts come from Fontsource and icons from Lucide.
