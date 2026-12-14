# Vishvamsinh Vaghela Portfolio

Personal portfolio and blog built with Next.js, JavaScript, Tailwind CSS, MDX, and Vercel Analytics. The site highlights work experience, education, skills, projects, social links, and long-form blog posts.

## Tech Stack

- Next.js 14 App Router
- React 18
- JavaScript
- Tailwind CSS
- MDX-style blog content from local `.mdx` files
- shadcn/ui-style components with Radix UI primitives
- Framer Motion / Motion animations
- Vercel Analytics

## Getting Started

### Prerequisites

- Node.js 18.17 or newer
- npm

### Installation

Clone the repository and install dependencies:

```bash
npm install
```

Start the local development server:

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

## Available Scripts

```bash
npm run dev
```

Runs the app in development mode.

```bash
npm run build
```

Creates a production build.

```bash
npm start
```

Starts the production server after running `npm run build`.

## Project Structure

```text
.
├── content/                 # Blog posts written as .mdx files
├── public/                  # Static assets such as images and logos
├── src/
│   ├── app/                 # Next.js App Router pages and layout
│   │   ├── blog/            # Blog listing and dynamic blog post routes
│   │   ├── globals.css      # Global styles
│   │   ├── layout.jsx       # Root layout and metadata
│   │   └── page.jsx         # Home page
│   ├── components/          # Reusable UI and page components
│   ├── data/                # Portfolio data and blog helpers
│   └── lib/                 # Shared utilities
├── components.json          # shadcn/ui configuration
├── next.config.mjs          # Next.js configuration
├── tailwind.config.js       # Tailwind CSS configuration
└── jsconfig.json            # JavaScript path aliases
```

## Customizing Portfolio Content

Most portfolio content lives in:

```text
src/data/resume.jsx
```

Update this file to change:

- Name, location, avatar, description, and summary
- Navigation links
- Email and social links
- Work experience
- Education
- Skills
- Featured projects

Static images and logos should be placed in:

```text
public/
```

Then reference them with paths such as:

```ts
avatarUrl: "/me.png"
```

## Adding Blog Posts

Blog posts are stored in:

```text
content/
```

Create a new `.mdx` file using a slug-style filename:

```text
content/my-new-post.mdx
```

Each post should include frontmatter:

```mdx
---
title: "My New Post"
publishedAt: "2026-05-29"
summary: "A short summary of the post."
---

Write your post content here.
```

The post will be available at:

```text
/blog/my-new-post
```

## Styling

Global styles are defined in:

```text
src/app/globals.css
```

Tailwind theme settings are defined in:

```text
tailwind.config.js
```

Reusable UI components are located in:

```text
src/components/
```

## Deployment

The project is ready to deploy on Vercel.

1. Push the repository to GitHub.
2. Import the project in Vercel.
3. Use the default Next.js settings.
4. Set the install command to `npm install` if needed.
5. Deploy.

Before deploying, update the site URL in `src/data/resume.jsx`:

```js
url: "https://your-domain.com"
```

This value is used for metadata, Open Graph tags, and blog URLs.

## Arcade: RogueFire

`/arcade/roguefire` is a 2D run-and-gun built for this site: a 30-mission
campaign in six chapters with bosses and cutscenes, an Endless Run with
boons and random events, online 2-player Co-op (room codes and
`/join/<code>` links), and Warzone team battles (2v2 to 4v4, five
minutes, capture points, bots fill empty seats). Everything lives in
`src/components/arcade/roguefire/`:

```text
core/       constants, seeded RNG, pools
engine/     the simulation (headless, fixed tick): player, weapons, enemies,
            bosses, props, triggers, nav graph, bot brain, warzone rules
content/    weapons, upgrades, themes, story, 30 levels (DSL), endless, maps
render/     canvas renderer, procedural pixel sprites, tiles, parallax, fx
audio/      WebAudio kit and dynamic music
net/        transport (Trystero P2P), protocol, host authority, client prediction
ui/         pixel UI kit, HUD, dialogue, screens
sim/        node scripts: validate levels, bot runs, network sim, warzone smoke
```

Headless checks (Node 18+):

```bash
npm run sim:roguefire
```

runs every campaign level through the reachability validator and a bot,
then the network, Warzone and Endless simulations. See `ASSET_CREDITS.md`
for the (short) list of third-party assets.

## License

The **code** is MIT-licensed: see [`LICENSE`](LICENSE). It began as Dillion
Verma's portfolio template, whose MIT notice is kept there alongside mine.
Fork it, change it and build your own site with it.

The MIT license covers the code only. These files are **not** covered and
may not be reused without permission:

- **My personal content:** the blog posts in `content/`, my résumé and the
  text in `src/data/resume.js`, my photos (`public/me.png`,
  `public/photos/`, `public/hackimg/`), and my project screenshots and
  icons (`public/grade.png`, `public/bruno.png`, `public/magic.png`,
  `public/prep.png`, `public/pe.png`, `public/outmail.png`,
  `public/icons/projects/`). © Vishvamsinh Vaghela, all rights reserved.
  If you fork this, swap in your own.
- **Other people's marks and artwork:** company and project logos
  (`public/*.png` logos such as GSoC, LFX, CNCF, HackerRank, Postman,
  AsyncAPI and MeetYourClass), the app icons in `public/icons/` and
  `public/pikachu.png` belong to their owners and appear here only to
  refer to them.
- **RogueFire's game assets** in `public/roguefire/` keep their own
  licenses (mostly CC0, one CC-BY 3.0); see
  [`ASSET_CREDITS.md`](ASSET_CREDITS.md) for each pack and its
  attribution.

The site's look is inspired by Windows 11 and Android. It is a fan-made
portfolio, not affiliated with or endorsed by Microsoft or Google, and it
uses no Microsoft or Google logos.
