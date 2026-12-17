# GElement

**Declarative, circuit-themed interactivity for React.** Instead of threading state through props and callbacks, you connect components with named **wires** that carry **power** (on/off) and an optional **signal** (a value). Switches drive wires, displays and panels respond to them, and a functional overlay can draw the wiring right on top of your page.

> ⚠️ **Pre-release (0.x).** The API is being designed in the open. See [docs/SPEC.md](docs/SPEC.md).

```tsx
<GCircuit>
	<GSwitch wire="menu" as="button">
		Menu
	</GSwitch>
	<GReceiver wire="menu" asChild>
		<nav className="hidden g-on:block">…</nav>
	</GReceiver>
</GCircuit>
```

## Status

| Layer                                                          | State           |
| -------------------------------------------------------------- | --------------- |
| `@styleeyes/g-element/core`: the framework-free circuit store  | Built, for v0.1 |
| React parts, hooks, and configs                                | Built, for v0.1 |
| `@styleeyes/g-element/tailwind`: Tailwind CSS variants         | Built, for v0.1 |
| Functional overlay (dev tool)                                  | Built, for v0.1 |
| Storybook: a demo device for each WAI-ARIA pattern             | Built, for v0.1 |
| `@styleeyes/g-element/demo`: those devices, for showcase sites | Built, for v0.1 |

## Install

```sh
npm install @styleeyes/g-element
```

## Styling with Tailwind CSS

Receivers show their wire's state in `data-g-power`, `data-g-edge`, and `data-g-signal` attributes. With Tailwind CSS 4, one line in your stylesheet adds variants for them:

```css
@import 'tailwindcss';
@plugin '@styleeyes/g-element/tailwind';
```

| Variant                    | Matches the element when                               |
| -------------------------- | ------------------------------------------------------ |
| `g-on:` / `g-off:`         | its wire is on / off (an element is on while it rises) |
| `g-rising:` / `g-falling:` | its wire is turning on / off                           |
| `g-signal-[web_apps]:`     | its wire's signal is `web apps` (`_` for a space)      |

They combine with Tailwind's own variants: `group-g-on:` and `peer-g-on:` follow a marked ancestor or sibling, `in-g-on:` any ancestor, `has-g-on:` a descendant, and `not-g-on:` inverts. Edge variants win over power variants for the same property, so `g-on:duration-150 g-rising:duration-300` is slower on the way in.

`tailwindcss` is an optional peer dependency; the rest of the library doesn't need it.

## Seeing the circuit

Press **Alt+Shift+G** (Option+Shift+G on a Mac) on any page built with GElement to draw its circuit over the page: each wire as a line through the elements connected to it, glowing while powered, with its name and signal. Press it again to close it. Its code loads only the first time it opens, so it costs visitors nothing until then.

It's held open by a wire, `/g-overlay`, so any switch can open it too. That gives visitors without a keyboard a way in, and the switch shows whether it's open:

```tsx
<GSwitch wire="/g-overlay">Show the wiring</GSwitch>
```

```tsx
<GCircuit overlay={{ chord: 'Ctrl+Alt+F2' }}>…</GCircuit> // another chord
<GCircuit overlay={{ wire: 'debug' }}>…</GCircuit>  // another wire
<GCircuit overlay={false}>…</GCircuit>               // turned off
```

Set `--g-overlay-color` in your CSS to change its color.

## Development

```sh
nvm use          # Node 26
npm install
npm run check    # typecheck, lint, test, build, smoke
npm run storybook        # every part, styled, at http://localhost:6007
npm run test:stories     # each story in a real browser
```

**How it's built:** the [developer guide](docs/dev/README.md) maps the repo, explains each system and the concepts behind it, and links the official docs.

**Releases** use [Changesets](https://github.com/changesets/changesets). Add a changeset with `npm run changeset` in any PR that changes published behavior. Merging to `prime` opens a release PR, and merging that publishes to npm.

**Developing against a consuming app:** apps can point their dev server at this repo's `src/` ("link mode") for hot reloading across repos. See the consuming app's docs.

## License

[MIT](LICENSE) © 2026 Aaron Clement. GElement is made at Style Eyes Creative.
