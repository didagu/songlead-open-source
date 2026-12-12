# Contributing to SongLead

Open a GitHub issue with the steps to reproduce, the outcome you expected, and the browser you used. For problems in generation, include the seed, set size, praise share, and language mode. Use a fictional song entry in examples and screenshots.

To contribute a change, fork the repository and start a branch from the default branch. Keep the change scoped to one issue. Run `pnpm install --frozen-lockfile`, `pnpm test`, and `pnpm build` before opening a pull request. Describe the behavior changed and give reviewers a short way to verify it. For UI changes, include a screenshot or a short recording with fictional data.

## Project layout

- `src/components/` contains the set editor, saved sets, catalog search, and lyrics view.
- `src/lib/` contains the generator, key handling, search, text sharing, and their tests.
- `data/` contains the fictional catalog and tags. Keep song IDs stable and give each new song a unique ID with a matching tag record. Each language in the song metadata needs a corresponding lyric block.
- `public/licenses/` contains notices for code and styles reused in the project.

Use newly written fictional lyrics for catalog changes. Include regression coverage when changing generator or search behavior. The [starter issues](docs/starter-issues.md) list small changes with acceptance criteria.
