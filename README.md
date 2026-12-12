# SongLead

**[Open the demo](https://didagu.github.io/songlead-open-source/)**

SongLead is a browser-based planner for praise and worship sets. Generate a set from a seed, lock or swap songs, change their order within a section, and save the result for later. The generator favors nearby keys in the praise section and orders worship songs by tempo.

The demo includes 28 fictional song entries with English and German lyrics, musical keys, and theme tags. Search by song number, title, theme, or lyrics. The app needs only a static web server at runtime. Sets, drafts, and preferences are stored in the current browser.

## Run locally

Use Node.js 22.12+ or 24+ and pnpm 10.33.0.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the local URL printed by Vite. Select **Generate set**, lock one song, and use **Re-roll unlocked** to see the other slots change. Save the set to find it under **Saved**. Use **Search** to find *Lanterns in the Orchard* and view both lyric languages.

## Keyboard shortcuts

Press `/` from any main tab to open **Search** and focus the song search field, so typing filters the catalog right away. The shortcut is ignored while you type in an editable field and while a dialog is open.

## Test and build

```sh
pnpm test
pnpm build
pnpm preview
```

The build type-checks the app and writes the static site to `dist/`. Serve that directory at a site root or a project path such as `/songlead-open-source/`. Vite uses relative asset URLs, and song links use URL fragments.

A seed reproduces the generation result for the same catalog and options. Sharing a set sends its text summary through the browser share sheet or clipboard, depending on browser support.

## Contribute

See [CONTRIBUTING.md](CONTRIBUTING.md) for the project layout, fixture guidance, and [starter issues](docs/starter-issues.md).

## License

SongLead and its original demo content are available under the [MIT License](LICENSE). UI components in `src/components/ui/` are derived from [shadcn/ui](https://github.com/shadcn-ui/ui). Their license and the licenses for the imported stylesheets are in [public/licenses/](public/licenses/). The production build also writes the bundled dependency notices to `dist/dependency-licenses.md`.
