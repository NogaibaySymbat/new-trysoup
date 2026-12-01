# The new trysoup.dev

A static site that presents a company and every one of its projects, so that a
visitor who is not in IT can tell what each project does, who it is for and
whether it can be used today. All content is read from `./site.json` at runtime.

- Home: `/#/` — what the company does, a status board of every project, search
  and a status filter, a card per project, about and contact.
- Project page: `/#/projects/<id>` — every field from the data: status, summary,
  install command (with copy), key numbers, features, description, links,
  related projects, license, tags, update date.

## Build

Requires Node.js 20 or newer.

```bash
npm ci && npm run package
```

This type-checks, builds the site into `dist/` and writes `dist.zip` with
`index.html` at the root of the archive.

To check it the way the jury does (plain static server, no rewrites):

```bash
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Then open <http://127.0.0.1:8000/> and <http://127.0.0.1:8000/#/projects/soup-cli>.

Other data sets: `npm run data:stress` copies the awkward test data into
`public/site.json` before a build, `npm run data:real` restores the real one.
You can also replace `dist/site.json` directly; no rebuild is needed.

## Project structure

```
src/
  data.ts        load site.json and normalise it (missing, null, "" and [] are the same)
  status.ts      plain-language status labels, ordering
  dom.ts         tiny element builder: strings always become text nodes
  components.ts  header, footer, status badge, links, icons
  theme.ts       dark/light theme, follows the system until the visitor picks one
  views/         home.ts, project.ts
  styles/        tokens, base, layout, motion, home, project
fixtures/        the real and the awkward data sets from the kit
```

## Notes

**Who it is for.** Someone who has never trained a model. The first screen
says what the company does in its own words and lists every project with a
status written as an answer: "Available now", "Beta", "In development",
"Archived". Each project page answers "Can I use it?" in one plain sentence.

**Main decisions.**
- No framework: plain TypeScript and Vite. The whole build is about 250 KB,
  fonts included, and Lighthouse mobile scores 99–100 for performance and
  accessibility.
- Data is never parsed as HTML. There is no `innerHTML`; links from the data
  are allowed only for `http`, `https` and `mailto`, anything else is shown as
  text. Every field is normalised once in `data.ts`, so views simply skip
  empty blocks.
- Nothing about a specific company is in the code. The header shows
  `company.name` as text and the tab icon is its first letter.
- Motion is decorative and never hides text: reveals move content but keep full
  contrast, and everything stops under `prefers-reduced-motion`.
- Visual language follows the current trysoup.dev: graphite, one terracotta
  accent, Geist and Geist Mono, square corners, key-like buttons.

**What I would change next.** Automated checks with Playwright that run the
jury's gate on every data set, and grouping by category when a company has
many more projects.

**AI tools.** I used Claude Code as a coding assistant to implement my
design decisions and run the layout checks. The design direction and visual
choices are mine, and I reviewed every change.

## Licenses

Geist and Geist Mono fonts: SIL Open Font License 1.1, bundled from
`@fontsource-variable`. Icons are drawn in code.
