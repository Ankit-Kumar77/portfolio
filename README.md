# Ankit Kumar · Portfolio

[Live site](https://helloankit.tech/) · [About](https://helloankit.tech/about/) · [Projects](https://helloankit.tech/#projects) · [Blog](https://helloankit.tech/blog/) · [RSS](https://helloankit.tech/rss/)

My portfolio brings together my work in DevOps, site reliability and software development. It runs on Cloudflare Workers and uses Astro, TypeScript and Tailwind CSS. I publish articles from a private writing desk, and readers can react or submit comments without an account.

## Local time

The **Your local time** clock on the homepage uses a timestamp from Cloudflare. The browser formats it in the visitor’s time zone, including daylight saving changes and the local 12-hour or 24-hour format. The clock uses the device’s time zone setting and doesn’t request location access. The standalone Astro preview falls back to the device clock.

## Atmospheres

Use the icon beside the **A** in the header to choose Midnight, Sunrise, Monsoon or Cosmic. New visitors start in Midnight. Automatic mode uses the browser’s local clock, with Sunrise from 06:00, Cosmic from 17:00 and Midnight from 22:00. Monsoon is available by manual selection. Choosing any scene turns off Automatic.

The browser stores scene and motion preferences under `portfolio-sky`. Reduce motion also respects the device setting. Audio starts only on request. Use **Follow atmosphere** in the track list for scene-specific music, or choose a track to keep it through scene changes.

## Writing desk

On Cloudflare, open [the writing desk](https://helloankit.tech/admin/) and sign in with the owner key. The footer also links to Admin. Sessions last up to 12 hours and are specific to each hostname. Sign out when you finish on a shared device.

On the Windows account that provisioned the key, run the following in PowerShell from the repository root. This copies the owner key to the clipboard without printing it. Save it in your password manager for use on other devices and clear the clipboard.

```powershell
.\portfolio\scripts\owner-key.ps1
```

The backup in `%LOCALAPPDATA%\helloankit-portfolio\owner.dpapi` is encrypted for that Windows user. Keep a separate password manager copy before changing computers. Never commit a key or paste it into a chat.

- Choose **New post**, enter a title, check the URL and write in Markdown. A summary, tags and an HTTPS cover image are optional.
- **Save draft** stores the post privately in cloud storage. Reopen the post from the list on any device. Save before closing the page or switching devices.
- Use **Preview** to check formatting. **Publish** adds the post to the blog and RSS feed immediately. Readers need access to the site. A published article keeps its URL when you edit its title.
- Choose **Edit** next to a saved post, then **Publish changes** to update it. **Move to drafts** hides the post and preserves its discussion. **Delete post** permanently removes the post, comments and reactions after confirmation. Manage Markdown files separately in Git.
- Open **Comments** to see **Pending review** and **Approved**. Approving makes a comment visible on a published post. Delete unwanted comments from either list. The number beside **Comments** counts submissions awaiting review.
- Readers can leave a plain-text comment under an optional name, without an account. Each browser can select one reaction per post and tap again to undo it. A random identifier in local storage remembers the selection. Clearing site data or switching browsers resets that identifier.
- **Profile** accepts a portrait, résumé PDF and booking URL. [Inbox](https://helloankit.tech/admin/#inbox) shows the latest 50 contact messages and the total count. The desk checks for new messages once a minute while visible. Use **Refresh** for an immediate check.

The Cloudflare Worker stores dashboard content in a private SQLite-backed Durable Object named `portfolio`. The two hosts of this Worker share the same store. Posts, files and inbox messages live outside the public Git repository. Code commits and deployments are separate from publishing an article.

## Run locally

Use Node.js 24 and npm. From the repository root, run the following commands.

```sh
cd portfolio
npm ci
npm run dev
```

Open the local address printed by Astro. Run `npm run build` to generate the static site in `portfolio/dist` and `npm run preview` to serve that build.

Run `npm run test:blog` inside `portfolio` to build and test the homepage timestamp, writing desk, public discussion and moderation using a temporary local Worker and sample data.

## Make it yours

| Content | Where to edit |
| --- | --- |
| Name, rotating roles, location and availability | [profile.ts](portfolio/src/data/profile.ts) |
| Visitor clock and homepage introduction | [Profile.astro](portfolio/src/components/Profile.astro) |
| Introduction, biography, interests and education | [profile.ts](portfolio/src/data/profile.ts) |
| Grouped skills, project images, demos and repositories | [work.ts](portfolio/src/data/work.ts) |
| Images and résumé PDF | [public](portfolio/public) |
| Blog posts | [posts](portfolio/src/posts) |
| Colours, typography and breakpoints | [global.css](portfolio/src/styles/global.css) and [themes.css](portfolio/src/styles/themes.css) |

Put a portrait and résumé in `portfolio/public`, then set `portrait` to `/portrait.webp` and `resume` to `/resume.pdf` if those are the file names. Empty optional fields hide the corresponding sections or links.

### Publish from a Markdown file

1. Copy [template.md](portfolio/src/posts/template.md) to a file such as `portfolio/src/posts/my-first-post.md`. The file name becomes the article URL under `/blog/`.
2. Fill in the title, description, date, tags and Markdown body. An optional `cover` points to an image such as `/images/cover.webp` in the public folder.
3. Set `draft` to `false` to include it in the blog and RSS feed. Drafts committed to this public repository are still visible on GitHub.
4. Commit the file and push to `main`. The blog orders published articles by date and estimates reading time automatically.

### Enable contact and booking

The hosted build uses its own inbox by default. To use an external form service, set `PUBLIC_FORM_ENDPOINT` to a public endpoint that accepts form data. An email address in the static profile enables the visitor’s email app when no endpoint is set. Keep private keys out of public settings.

With the built-in contact form, the Worker saves each submission to the private inbox before attempting an optional email copy. The copy requires a Cloudflare `send_email` binding named `CONTACT_MAIL`, a verified sending domain for the sender in [notify.js](portfolio/worker/notify.js), and a verified destination stored in the Worker secret `CONTACT_TO`. The visitor's email is the reply address. Keep the destination out of Git and the public profile.

The desk shows whether each message stayed in the inbox only, is pending, failed to send, or was accepted by Cloudflare. Acceptance does not confirm delivery to the recipient's mailbox. Enabling email affects future submissions only.

## Deployment

Cloudflare Workers Builds deploys pushes to `main` automatically. Publishing a post through the writing desk updates the live blog without a Git commit.

### Check the live revision

The CI build adds the Git commit ID to the `X-Portfolio-Commit` header on public pages. Compare it with the latest commit in [main](https://github.com/Ankit-Kumar77/portfolio/commits/main). From Windows PowerShell, run

```powershell
git rev-parse HEAD
(Invoke-WebRequest -UseBasicParsing https://helloankit.tech/).Headers['X-Portfolio-Commit']
```

Use `portfolio` as the build root. The production origin defaults to `https://helloankit.tech` for feed links, canonical URLs and the sitemap. Set `SITE_URL` to override it for a separate deployment.

### Cloudflare Workers Free

Run these commands inside `portfolio` after authorizing Wrangler for the Cloudflare account that owns the domain.

```sh
npm run build:cloudflare
npx wrangler deploy --dry-run
npm run deploy:cloudflare
```

The [Cloudflare configuration](portfolio/wrangler.jsonc) defines the Worker, static asset directory, and SQLite migration. Keep the binding, class name and object name stable across releases to preserve the data. Only fingerprinted assets bypass the Worker. The editor, feeds and public HTML are served by the Worker. If a free quota is exhausted, requests can fail until the quota resets.

For a fresh installation, provision the `ADMIN_KEY` Worker secret after deploying. On Windows, run `.\scripts\owner-key.ps1 -Action Provision` from `portfolio`. It generates a random key on the first run and reuses the existing encrypted backup on subsequent runs. On other systems, use `npx wrangler secret put ADMIN_KEY` with a password manager generated, high-entropy printable ASCII key (32 to 128 characters). Changing the secret invalidates all sessions. The login fails closed if the secret is absent.

The standalone Astro development server and static builds show file-based content only. They do not provide hosted sign-in, storage or the inbox.
