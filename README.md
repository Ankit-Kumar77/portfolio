# Ankit Kumar · Portfolio

A DevOps and site reliability portfolio built with Astro, TypeScript and Tailwind CSS. The landscape uses SVG, the rain runs on Canvas, and the optional soundtrack uses the Web Audio API.

## Writing desk

On the hosted site, open `/admin/` and sign in with the owner’s ChatGPT account. The footer also links to Admin.

- Choose **New post**, enter a title, check the URL and write in Markdown. A summary, tags and an HTTPS cover image are optional.
- **Save draft** stores the post privately in cloud storage. Reopen the post from the list on any device. Save before closing the page or switching devices.
- Use **Preview** to check formatting. **Publish** adds the post to the blog and RSS feed immediately. Readers need access to the site. A published article keeps its URL when you edit its title.
- **Publish changes** updates a live article. **Move to drafts** removes it from the blog and keeps an editable copy.
- **Profile** accepts a portrait, résumé PDF and booking URL. **Inbox** shows the last 50 messages from the contact form.

Dashboard content lives in the hosted bucket, separate from the public Git repository. Code commits and deployments are separate from publishing an article.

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

### Publish from a Markdown file

1. Copy [template.md](portfolio/src/posts/template.md) to a file such as `portfolio/src/posts/my-first-post.md`. The file name becomes the article URL under `/blog/`.
2. Fill in the title, description, date, tags and Markdown body. An optional `cover` points to an image such as `/images/cover.webp` in the public folder.
3. Set `draft` to `false` to include it in the blog and RSS feed. Drafts committed to this public repository are still visible on GitHub.
4. Commit the file and rebuild the site. The blog orders published articles by date and estimates reading time automatically.

### Enable contact and booking

The hosted build uses its own inbox by default. To use an external form service, set `PUBLIC_FORM_ENDPOINT` to a public endpoint that accepts form data. An email address in the static profile enables the visitor’s email app when no endpoint is set. Keep private keys out of public settings.

### Deploy

Use `portfolio` as the build root. Set `SITE_URL` to the deployed origin for feed links, canonical URLs and the sitemap.

The hosted version uses `npm run build:site` and the Worker in `dist/server/index.js`. Sites supplies a private `.openai/hosting.json` with the site project ID, `"r2": "BUCKET"` and `"d1": null`. Configure `ADMIN_EMAIL` as a server secret matching the owner's ChatGPT account. The first verified owner visit pins the site-specific user ID. The Worker relies on the platform to authenticate the visitor and supply trusted identity headers. Only deploy it behind that authentication boundary.

The standalone Astro development server and static builds show file-based content only. They do not provide hosted sign-in, storage or the inbox.

## Credits

The layout and interactions draw inspiration from [Raj Tiwari’s portfolio](https://rajtiwari.xyz/). Fonts come from Fontsource and icons from Lucide.
