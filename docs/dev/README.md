# Developer guide

How GElement is built, for learning and for reference. The **map** below walks the repo from the top down. Each system lists the features and concepts it uses, where to see them in the code, and the official docs to read next. **Guides** go deeper on one system at a time.

What GElement _is_ and how its API is designed lives in [SPEC.md](../SPEC.md); setup and workflow live in the [README](../../README.md) and [CONTRIBUTING.md](../../CONTRIBUTING.md).

## Guides

| Guide                                                        | Covers                                                                                              |
| ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| [The circuit store](circuit-store.md)                        | `createCircuit()`: wires, drivers, buses, and how probes are told of changes                        |
| [Triggers, scopes, and wire paths](triggers-scopes-names.md) | The parsers behind `trigger="…"`, breakpoint scopes, and wire paths                                 |
| [The React layer](react-layer.md)                            | `<GCircuit>`, `<GDevice>`, reader hooks, receivers, the parts, configs, prerendering, and hydration |
| [The Tailwind plugin](tailwind.md)                           | How Tailwind CSS 4 loads the plugin, `addVariant` and `matchVariant`, and how the variants compose  |
| [Storybook and the demo devices](storybook.md)               | The demo devices and using them on a site, stories as browser tests, and the demo page's grid       |
| [The overlay](overlay.md)                                    | The key chord, loading on demand with `lazy`, measuring the page, and the layout math               |
| [Publishing to npm](publishing.md)                           | ESM output, the `exports` map, Changesets, release PRs, Trusted Publishing                          |

Add a guide when a system gets big enough to need a walkthrough, and link it from the map below.

## Map of the repo

```
g-element/
├── src/                      The library's TypeScript source
│   ├── index.ts              Root entry point: re-exports everything public
│   ├── tailwind/             The `@styleeyes/g-element/tailwind` entry point: Tailwind CSS variants
│   ├── overlay/              The overlay's chord, layout, and drawing; GCircuit loads the drawing as its own chunk
│   ├── demo/                 The `@styleeyes/g-element/demo` entry point: a styled device for each WAI-ARIA pattern
│   ├── react/                React components and hooks over the circuit store
│   │   ├── index.ts          Everything public from the React layer
│   │   ├── GCircuit.tsx      Provides one circuit per tree, built from its schematic
│   │   ├── overlay.tsx       Opens the overlay from its wire and key chord, loading it the first time
│   │   ├── context.ts        The board and device contexts; useBoard requires a <GCircuit>
│   │   ├── GDevice.tsx       Devices: bundled wires with their own schematic
│   │   ├── hooks.ts          usePower, useSignal, useEdge, useWire, useCircuit
│   │   ├── receiver.tsx      useReceiver and <GReceiver>: data-g-* attributes and edge holds
│   │   ├── settle.ts         Holds edges while CSS transitions run
│   │   ├── listeners.ts      Native listeners for trigger strings
│   │   ├── media.ts          Breakpoint scopes, answered by matchMedia
│   │   ├── slot.tsx          asChild: passes props to the child element
│   │   ├── configs/          GSwitch's dismiss, focusin, and noscroll
│   │   └── parts/            The parts: inputs and displays that work wires
│   │       ├── input.tsx     Shared by inputs: ref callbacks, the rendered element
│   │       ├── press.ts      Enter and Space press a non-native button
│   │       ├── switch.tsx    GSwitch: latches or holds a wire, with its signal
│   │       ├── switchboard.ts  useGSwitchboard: roving tabindex and arrow keys for a group
│   │       ├── rotary.tsx    GRotary and GPosition: step a wire's signal through positions
│   │       ├── hold.tsx      GHold: keeps a wire on while hovered or focused
│   │       └── demux.tsx     GDemux and GOutput: show the output matching the signal
│   └── core/                 The circuit store: plain TypeScript, no React, no DOM
│       ├── index.ts          The `@styleeyes/g-element/core` entry point
│       ├── circuit.ts        createCircuit(): wires, drivers, buses, edges, probes
│       ├── registry.ts       What's connected to each wire
│       ├── names.ts          resolveWirePath(): wire names → wire paths
│       ├── scope.ts          parseScope(): breakpoint scope → media query
│       ├── trigger.ts        parseTrigger(): trigger strings → entries
│       └── *.test.ts         Unit tests, beside the file they test (React's: *.test.tsx)
├── stories/                  The Storybook: each demo device alone, and a page that holds them all
├── .storybook/               Its config: addons, the source alias, and the day and night switch
├── dist/                     Build output (git-ignored): .js, .d.ts, and source maps
├── docs/                     SPEC.md (the design), PLAN.md (the build plan), and this guide
├── .changeset/               Changesets config, plus pending release notes
├── .github/                  CI and release workflows, and the PR template
└── tsconfig*.json, *.config.*  TypeScript, Vitest, ESLint, Prettier
```

### The React layer: `src/react/`

Components and hooks over the circuit store, and the parts built on them. Concepts: context, `useState` initializers, `useSyncExternalStore`, `useId`, layout effects, ref callbacks with cleanup, `asChild` slots, prerendering, and hydration. The parts add compound components, roving tabindex, WAI-ARIA roles and states, adjusting state during render, and measuring with `ResizeObserver`. The configs add focus management, `focusout` and Escape handling across nested panels, and a page-wide scroll lock.
Guide: [The React layer](react-layer.md)

### The public API: `package.json` and `src/index.ts`

What other projects can import is decided in `package.json`, not by which files exist.

- **The `exports` map** lists every entry point: `.` (the package root, from `src/index.ts`), `./core`, `./tailwind`, and `./demo`. Anything not listed can't be imported, which keeps internal files private. Inside each entry, `types` comes first so TypeScript finds the `.d.ts` before the JavaScript.
  Docs: [Package entry points](https://nodejs.org/api/packages.html)
- **`"type": "module"`** makes every `.js` file an ES module (`import`/`export`), not CommonJS (`require`).
- **`"sideEffects": false`** promises bundlers that importing a file does nothing on its own, so they can drop ("tree-shake") any part an app doesn't use.
  Docs: [Tree shaking](https://webpack.js.org/guides/tree-shaking/)
- **`files`** decides what goes into the npm package: `dist`, plus `src` (minus tests), so the published declaration maps can take an editor's "go to definition" straight to the TypeScript source.
- **`peerDependencies`** names React as a dependency the _host app_ provides, so an app never ends up with two Reacts. It's marked optional because `core/` doesn't need React at all. `react-dom` is a peer for the overlay's portal, optional for the same reason, and `tailwindcss` is an optional peer needed only by `./tailwind`.
  Docs: [package.json](https://docs.npmjs.com/cli/v11/configuring-npm/package-json)

### The overlay: `src/overlay/`, `src/react/overlay.tsx`

Draws the circuit over the page, opened by anyone with a key chord or a switch on its wire. Concepts: code splitting with `React.lazy`, dynamic `import()`, and `<Suspense>`; `KeyboardEvent.code` versus `key`; portals; `getBoundingClientRect()` and fixed positioning; batching measurements into one animation frame; capturing events that don't bubble; and SVG drawing.
Guide: [The overlay](overlay.md)

### The demo devices: `src/demo/`, `stories/`

A styled device for each WAI-ARIA pattern, shipped as `./demo` for showcase sites and shown in Storybook, where each story is also a browser test. Concepts: Component Story Format, decorators and parameters, `play` functions with Testing Library queries and `userEvent`, accessibility checks with axe, Vitest's browser mode, and a grid laid out with container queries.
Guide: [Storybook and the demo devices](storybook.md)

### The Tailwind plugin: `src/tailwind/`

Variants for Tailwind CSS 4 that match the `data-g-*` attributes receivers render. Concepts: Tailwind's plugin API (`addVariant`, `matchVariant`), the `&` placeholder in variant selectors, CSS attribute selectors and their escaping, and why rule order decides between two variants that both match. The plugin imports only types from `tailwindcss`, so its built file has no imports at all.
Guide: [The Tailwind plugin](tailwind.md)

### TypeScript: `tsconfig.json`, `tsconfig.build.json`

- **Two configs.** `tsconfig.json` typechecks everything, tests and config files included (`npm run typecheck`). `tsconfig.build.json` extends it to emit `dist/`: JavaScript, `.d.ts` type declarations, and maps, leaving the tests out.
- **`NodeNext` modules.** Imports between source files end in `.js` (`from './circuit.js'`), even though the file on disk is `circuit.ts`. TypeScript resolves `.js` to the `.ts` file and leaves the import text as it is, and Node needs that extension at runtime. The [publishing guide](publishing.md#esm-output-and-the-js-extension) tells the story of when this went wrong.
  Docs: [Modules reference](https://www.typescriptlang.org/docs/handbook/modules/reference.html)
- **Stricter than `strict`**, all in the [tsconfig reference](https://www.typescriptlang.org/tsconfig/):
  - `noUncheckedIndexedAccess`: `array[i]` and `record[key]` may be `undefined`, so you must check.
  - `exactOptionalPropertyTypes`: an optional property may be left out, but not set to `undefined` explicitly.
  - `verbatimModuleSyntax`: type-only imports and exports must say so (`export type { Circuit }` in [`core/index.ts`](../../src/core/index.ts)), so the compiler can delete them without guessing.

### The circuit store: `src/core/`

The single source of truth for every wire's power and signal. It's framework-free, so the React layer (and maybe someday a custom-element layer) is a thin adapter over it ([SPEC.md §2a](../SPEC.md#2a-how-the-tiers-would-work-and-why-v1-is-react-only)). Concepts: closures for private state, `Map`, `Set`, and `Symbol` keys, frozen measurements, batched notifications, injectable timers, and the attach-and-detach pattern React's `useSyncExternalStore` expects.
Guide: [The circuit store](circuit-store.md)

### Tests: `*.test.ts`, `vitest.config.ts`

- **Vitest** runs the tests in `src/**/*.test.ts`, next to the code they test. That's its `unit` project. A second, `stories`, runs every story in a real browser (`npm run test:stories`); see [Storybook](storybook.md#stories-as-tests).
- **`globals: true`** makes `describe`, `it`, `expect`, and `vi` available without importing them; `"types": ["vitest/globals"]` in `tsconfig.json` tells TypeScript about them.
- **`environment: 'jsdom'`** gives tests a simulated browser DOM. It lays nothing out and runs no CSS transitions, so tests stand in for what it lacks: `vi.stubGlobal` for a missing global like `ResizeObserver`, and `vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get')` for layout sizes, both undone in `afterEach`. See [`demux.test.tsx`](../../src/react/parts/demux.test.tsx).
- **React Testing Library** renders components into that DOM (`render`, `renderHook`), and `act()` makes React finish every update before the test looks. Docs: [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/), [`act`](https://react.dev/reference/react/act)
- **`// @vitest-environment node`** at the top of a test file runs it without a DOM, as [`prerender.test.tsx`](../../src/react/prerender.test.tsx) does to prove prerendering never touches the browser.
- **`vi.fn()`** makes a spy: a stand-in function that records its calls, so a test can assert `toHaveBeenCalledTimes(1)`. See the notification tests in [`circuit.test.ts`](../../src/core/circuit.test.ts).

Docs: [Vitest guide](https://vitest.dev/guide/), [config](https://vitest.dev/config/), [`vi`](https://vitest.dev/api/vi.html)

### Quality checks: `npm run check`

`check` runs, in order: typecheck, lint (ESLint, then Prettier's formatting check), tests, build, and **smoke**. Smoke imports the built `dist/index.js`, `dist/tailwind/index.js`, and the overlay's lazily loaded `dist/overlay/GOverlay.js` with plain Node, which catches a package that compiles but can't actually load.

- **ESLint** uses `typescript-eslint`'s strict rules and React's rules of hooks, in a flat config (`eslint.config.js`). Docs: [Configuration files](https://eslint.org/docs/latest/use/configure/configuration-files)
- **Prettier** owns formatting (tabs, single quotes, 100 columns). Docs: [Prettier](https://prettier.io/docs/)

### CI and releases: `.github/workflows/`, `.changeset/`

- **`ci.yml`** runs typecheck, lint, tests, and build on every pull request and every push to `prime`, which requires them to pass. A second job runs the stories in Chromium and builds the Storybook.
- **`release.yml`** and **Changesets** turn merged changes into npm releases.
  Guide: [Publishing to npm](publishing.md)
