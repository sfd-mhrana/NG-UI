# NG-UI

Development workspace for **[@flusys/ng-ui](projects/ng-ui/README.md)**, a native Angular 22 UI component library: signal-based, standalone, zoneless-ready and styled with Tailwind CSS v4.

The workspace holds two Angular projects:

| Project | Path | What it is |
| --- | --- | --- |
| `ng-ui` | [projects/ng-ui](projects/ng-ui) | The library that gets published to npm. Component docs and API are in its [README](projects/ng-ui/README.md). |
| `showcase` | [projects/showcase](projects/showcase) | A dev app that renders every component, for checking changes while you work. It is not published. |

## Requirements

- Node.js 24 and npm 11 (the versions this workspace is developed with)

## Getting started

```bash
git clone git@github.com:sfd-mhrana/NG-UI.git
cd NG-UI
npm install
npm start
```

`npm start` serves the showcase at **http://localhost:4300**. The showcase imports the library straight from `projects/ng-ui` source, so edits to a component reload in the browser without rebuilding the library.

## Scripts

| Command | What it does |
| --- | --- |
| `npm start` | Serve the showcase on port 4300 |
| `npm run build` | Build the library into `dist/ng-ui` (and copy its README in) |
| `npm run watch` | Rebuild the library on every change |
| `npm test` | Run the library unit tests once (Vitest, jsdom) |
| `npm run test:watch` | Run the library tests in watch mode |
| `npm run build:showcase` | Production build of the showcase into `dist/showcase` |
| `npm run pack` | Build the library and create an npm tarball in `dist/ng-ui` |
| `npm run publish:dry` | Build the library and do a trial `npm publish` |

## Project layout

```
NG-UI/
├── projects/
│   ├── ng-ui/                    library source
│   │   ├── components/           one folder per component or directive
│   │   ├── services/             MessageService, ConfirmationService, NgUIConfig, …
│   │   ├── themes/               presets, palettes, theme applier, tailwind.scss
│   │   ├── interfaces/           MenuItem, TreeNode
│   │   ├── public-api.ts         everything the package exports
│   │   └── package.json          the published package's manifest and version
│   └── showcase/
│       ├── public/i18n/en.json   showcase UI text
│       └── src/app/
│           ├── app.ts            shell: sidebar, theme preset/colour and dark-mode switch
│           ├── i18n/             file-based translate service and pipe
│           └── showcase/         demo pages, one per component category
├── angular.json
├── tsconfig.json                 maps @flusys/ng-ui to the library source
└── vitest-base.config.ts         shared Vitest setup (jsdom polyfills)
```

## Working on the library

- **Adding a component:** create it under `projects/ng-ui/components/<name>/`, export it from [public-api.ts](projects/ng-ui/public-api.ts), add a `.spec.ts` next to it, and add a demo to the matching page in `projects/showcase/src/app/showcase/pages/`.
- **Styling:** components use Tailwind utility classes and theme tokens (`--f-*` CSS variables). Apps that use the library must run Tailwind CSS v4 and add an `@source` line for the package; see [Styles](projects/ng-ui/README.md#styles-tailwind-css-v4) in the library README.
- **Showcase text:** demo pages use `{{ 'key' | translate }}`; the strings live in [public/i18n/en.json](projects/showcase/public/i18n/en.json). Add another language by adding `<lang>.json` and calling `TranslateService.use('<lang>')`.

## Releasing

1. Bump `version` in [projects/ng-ui/package.json](projects/ng-ui/package.json).
2. `npm test` and `npm run publish:dry` to check the build and the package contents.
3. `cd dist/ng-ui && npm publish`.

## VS Code

The `.vscode` folder has ready-made entries:

- **Run and Debug:** `Showcase: dev + Open Browser` (starts the server and opens Chrome), `Showcase: debug in Chrome` (with breakpoints), `Library: test`.
- **Tasks:** `Cmd+Shift+B` runs the showcase and opens the browser; `Library: build`, `Library: test` and `Library: test (watch)` are under *Run Task*.

Recommended extensions (Angular Language Service, Tailwind CSS IntelliSense, Vitest) are listed in `.vscode/extensions.json`.

## License

MIT
