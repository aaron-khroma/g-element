# Storybook and the demo devices

[Storybook](https://storybook.js.org/docs) renders components on their own, each in states described as **stories**. GElement ships no styles, so its demo devices are its worked examples: every part, styled, implementing a real [WAI-ARIA pattern](https://www.w3.org/WAI/ARIA/apg/patterns/). The devices ship as `@styleeyes/g-element/demo`, so the Style Eyes site shows the same ones. Each story is a browser test too.

```sh
npm run storybook         # the workshop, at http://localhost:6007
npm run test:stories      # every story as a test, in headless Chromium
npm run build-storybook   # a static copy in storybook-static/ (git-ignored)
```

The tests need Playwright's browser once: `npx playwright install chromium-headless-shell`.

## What's in it

| File                                                                 | Holds                                                                    |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| [`src/demo/`](../../src/demo)                                        | The devices: one labeled box per pattern, each with wires of its own     |
| [`stories/Devices.stories.tsx`](../../stories/Devices.stories.tsx)   | Each device alone, with a `play` function that works it                  |
| [`stories/DemoPage.stories.tsx`](../../stories/DemoPage.stories.tsx) | All of them on one page, at each column count, and with the overlay open |
| [`stories/DeviceGrid.tsx`](../../stories/DeviceGrid.tsx)             | That page: an intro box and the devices, placed on Gridiv's grid         |
| [`stories/theme.css`](../../stories/theme.css)                       | Tailwind, GElement's variants, and the Style Eyes site's colors          |
| [`stories/strand.css`](../../stories/strand.css)                     | The design the devices are drawn in, copied from the Style Eyes site     |

The stories live outside `src/`, so they're in neither the build nor the npm package. They import `@styleeyes/g-element` and `@styleeyes/g-element/demo` by name, as an app would, and an alias points those at the source: in [`.storybook/main.ts`](../../.storybook/main.ts) for Vite, and in `tsconfig.json`'s `paths` for TypeScript. Tailwind's `@plugin` follows Vite's alias too.

The devices and the patterns they implement:

| Device                                                    | Pattern                     | Parts                                                            |
| --------------------------------------------------------- | --------------------------- | ---------------------------------------------------------------- |
| [`ToggleDevice`](../../src/demo/ToggleDevice.tsx)         | Button (toggle)             | `GSwitch`, `GReceiver`                                           |
| [`SwitchDevice`](../../src/demo/SwitchDevice.tsx)         | Switch                      | `GSwitch aria="switch"`, `usePower`, a starting state            |
| [`RadioDevice`](../../src/demo/RadioDevice.tsx)           | Radio group                 | `GRotary`, `g-signal-[…]:`                                       |
| [`ToolbarDevice`](../../src/demo/ToolbarDevice.tsx)       | Toolbar                     | `useGSwitchboard`                                                |
| [`TabsDevice`](../../src/demo/TabsDevice.tsx)             | Tabs                        | `GRotary aria="tablist"`, `GDemux`                               |
| [`CarouselDevice`](../../src/demo/CarouselDevice.tsx)     | Carousel (no auto-rotation) | `useGRotary`'s previous and next, `GDemux`                       |
| [`AccordionDevice`](../../src/demo/AccordionDevice.tsx)   | Accordion                   | a bus with a `pullup`, `GDemux fit="height"`                     |
| [`DisclosureDevice`](../../src/demo/DisclosureDevice.tsx) | Disclosure                  | `GSwitch aria="expanded"`, `GDemux fit="height"`                 |
| [`TooltipDevice`](../../src/demo/TooltipDevice.tsx)       | Tooltip                     | `GHold`, a scoped trigger pair, `dismiss`, `aria="none"`         |
| [`MenuDevice`](../../src/demo/MenuDevice.tsx)             | Menu button                 | `dismiss`, `focusin`, `noscroll="max-md"`, `useGSwitchboard`     |
| [`AlertDevice`](../../src/demo/AlertDevice.tsx)           | Alert                       | `GDemux role="alert"`                                            |
| [`TaglineDevice`](../../src/demo/TaglineDevice.tsx)       | none (links)                | hover and focus triggers with signals, `fallback`, `fit="width"` |

## Stories as tests

A story's [`play` function](https://storybook.js.org/docs/writing-stories/play-function) runs after it renders, to use it as a person would and check the result. The [Vitest addon](https://storybook.js.org/docs/writing-tests/integrations/vitest-addon) turns every story into a test in a real browser, which has what jsdom lacks: layout, transitions, and real focus. A story passes if it renders, its `play` function finishes, and [axe](https://storybook.js.org/docs/writing-tests/accessibility-testing) finds no violations.

[`vitest.config.ts`](../../vitest.config.ts) splits the tests into two [projects](https://vitest.dev/guide/projects):

- **`unit`** (`npm test`): jsdom, fast, and part of `npm run check`.
- **`stories`** (`npm run test:stories`): each story twice, once as normal and once with `prefers-reduced-motion: reduce`, through Playwright's [`reducedMotion`](https://playwright.dev/docs/api/class-browser#browser-new-context-option-reduced-motion) option. CI runs it as its own job.

Two habits keep `play` functions steady:

- **Use the `userEvent` the function is given,** not an imported one. It remembers where the pointer is between calls, so moving to one element leaves the last.
- **Wait for anything that animates** with `waitFor`. An output stays mounted while it falls, and a rising one starts out transparent.

Stories render only in the browser, so they can't catch a prerendering mistake. [`demo.test.tsx`](../../src/demo/demo.test.tsx), a unit test, prerenders every device and hydrates them. It fails on a mismatch, such as a receiver's `<div>` inside a `<p>`, which browsers move when they parse the HTML.

## The demo page's grid

[`device-grid.css`](../../stories/device-grid.css) is [Gridiv](https://github.com/aaron-khroma/gridiv)'s grid: square 84px cells with 12px gaps, and 12, 10, 8, 6, or 4 columns depending on the width. Below 4 columns' width, the cells shrink instead. Each device has a place at every column count. They're written as CSS variables, and [container queries](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_containment/Container_queries) choose between them, so nothing is measured in JavaScript and prerendered HTML is already laid out.

## Using the devices on a site

The devices are showcase code, not API: they can change in any release. Each fills the box it's put in, so the page decides where they go. A site needs:

- A `<GCircuit>` around them, and Tailwind CSS 4 with GElement's `@plugin`.
- A [`@source`](https://tailwindcss.com/docs/detecting-classes-in-source-files) for their classes, since Tailwind skips `node_modules` and doesn't follow imports. A second line covers link mode, where the classes are in the sibling repo; Tailwind skips a `@source` whose folder is missing, so both can stay. Paths are relative to the stylesheet, here one folder below the app's root:

  ```css
  @source '../node_modules/@styleeyes/g-element/dist/demo';
  @source '../../g-element/src/demo';
  ```

- The design the devices are drawn in, _strand-type_: one-pixel lines, indicator lights, and frosted glass. The devices only name its utilities (`strand`, `mote`, `pane`, …), and the page defines them, so a site can retune the look without a release of GElement. The Style Eyes site owns the design; [`stories/strand.css`](../../stories/strand.css) is a copy of it, and [`src/demo/index.ts`](../../src/demo/index.ts) lists every name the devices use.

## Adding a device

1. Write `src/demo/<Name>Device.tsx` around [`Device`](../../src/demo/Device.tsx), which gives it a label and its own wires, and export it from [`src/demo/index.ts`](../../src/demo/index.ts). Draw it with the strand utilities, and add any new names to that file's list.
2. Add a story with a `play` function to `Devices.stories.tsx`. Its `cells` parameter is the device's size.
3. Give it a place at all five column counts in [`DeviceGrid.tsx`](../../stories/DeviceGrid.tsx). The `Columns…` stories check that it fits its cells.
4. Give every transition a `motion-reduce:` counterpart.
