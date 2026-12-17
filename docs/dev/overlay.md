# The overlay

The overlay draws the circuit over the page: every wire as a line through the elements connected to it, glowing while powered, labeled with its wire path and signal. Like the browser's dev tools, anyone can open it on any page built with GElement, production included, by pressing **Alt+Shift+G** (Option+Shift+G on a Mac). Pressing the chord again closes it.

```tsx
<GCircuit>…</GCircuit>                               // on, with Alt+Shift+G
<GCircuit overlay={{ chord: 'Ctrl+Alt+F2' }}>…</GCircuit> // another chord
<GCircuit overlay={{ wire: 'debug' }}>…</GCircuit>  // another wire
<GCircuit overlay={false}>…</GCircuit>               // off: no listener at all
```

`overlay={false}` is for apps that keep their wiring private, or want the chord for something else. The color is `--g-overlay-color`, which an app can set in its CSS (the Style Eyes site maps it to spinel).

It lives in two places:

| File                                                     | Ships in                    | Does                                                        |
| -------------------------------------------------------- | --------------------------- | ----------------------------------------------------------- |
| [`react/overlay.tsx`](../../src/react/overlay.tsx)       | the main bundle             | listens for the chord, and loads and shows the overlay      |
| [`overlay/chord.ts`](../../src/overlay/chord.ts)         | the main bundle             | parses a chord and matches it against key events            |
| [`overlay/GOverlay.tsx`](../../src/overlay/GOverlay.tsx) | its own chunk, loaded later | measures the page and draws the SVG                         |
| [`overlay/layout.ts`](../../src/overlay/layout.ts)       | its own chunk, loaded later | turns connections and their boxes into lines, labels, chips |

## Loading on demand

Being on everywhere is only reasonable if it costs visitors nothing. `react/overlay.tsx` loads `GOverlay` with [`React.lazy`](https://react.dev/reference/react/lazy) and a dynamic [`import()`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/import):

```tsx
const GOverlay = lazy(async () => {
	const { GOverlay } = await import('../overlay/GOverlay.js');
	return { default: GOverlay };
});
```

`tsc` leaves `import()` as it is in `dist/react/overlay.js`. When an app is built, its bundler (Vite, webpack, Next.js, …) sees a dynamic import and [puts the module in a chunk of its own](https://vite.dev/guide/features#dynamic-import), fetched only when the code runs. `lazy` runs it the first time `<GOverlay />` renders, which is the first time the overlay opens; until it arrives, the [`<Suspense>`](https://react.dev/reference/react/Suspense) boundary around it renders nothing. Built with Vite, the overlay's chunk is about 3 KB, and the main bundle keeps only the chord listener.

The boundary matters even with nothing to show. Without one, the suspension would reach the root, and React would hold back every update to the page until the chunk arrived. [`overlay-loading.test.tsx`](../../src/react/overlay-loading.test.tsx) holds the import open and checks that a click still works meanwhile.

`lazy` wants a module whose default export is the component, so the loader returns `{ default: GOverlay }` from the named export.

Nothing about the overlay reaches a prerender. The chord listener is added in an effect, which never runs on the server, and the overlay starts closed, so the server HTML is the same with it on or off (a test in [`prerender.test.tsx`](../../src/react/prerender.test.tsx) checks this).

## The overlay's wire

Whether the overlay is open is the power on a wire, `g-overlay`, from the root of the circuit. The chord toggles it like any latching switch, and [`OverlayToggle`](../../src/react/overlay.tsx) shows the overlay while it reads powered. Being a wire, it gets everything a wire has for free:

- **Any switch opens it.** `<GSwitch wire="/g-overlay">`, from any device (the leading `/` names it from the root), gives visitors without a keyboard a way in. The Storybook's demo page turns its printed shortcut into one.
- **Switches show its state.** The switch reads pressed, and its `g-on:` styles apply, whether it or the chord opened the overlay.
- **It draws itself.** The overlay connects to the wire as a receiver labeled `GOverlay`, so while it's open, the wire shows the switches that open it, with the overlay as a chip.

The `g-` prefix, like `data-g-power`'s, keeps it from meeting an app's own wire named `overlay`. An app that has a `g-overlay` wire already can pick another with `overlay={{ wire }}`.

## The chord

[`chord.ts`](../../src/overlay/chord.ts) parses `Alt+Shift+G` into the modifiers that must be held and one key. Modifiers can be written in any order or case, with aliases (`Option`, `Cmd`, `Control`). A letter or digit becomes its physical key (`KeyG`, `Digit1`); anything longer is taken as a key code already (`F2`, `Backquote`). A chord without a key, or with two, throws, and since it's parsed while `GCircuit` renders, the error appears where the mistake is.

Matching compares [`event.code`](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/code), the physical key, not [`event.key`](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/key), the character it types. On a Mac, Option changes the character: Option+Shift+G types `˝`, so a chord matched on `key` would never fire there. Every modifier must match exactly, so Ctrl+Alt+Shift+G doesn't open an `Alt+Shift+G` overlay.

The listener in `react/overlay.tsx`:

- listens on `window`, the last stop for a bubbling key event, and skips events with `defaultPrevented` set. A page that uses the chord itself can call `preventDefault()` first and keep it, without turning the overlay off.
- skips [`event.repeat`](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/repeat), so holding the keys toggles once.
- calls `preventDefault()` when it does toggle, so a focused text field doesn't also get `˝`.

## Measuring and drawing

[`GOverlay`](../../src/overlay/GOverlay.tsx) renders one `<svg>` through a [portal](https://react.dev/reference/react-dom/createPortal) into `document.body`, outside the app's own elements. It's `position: fixed` over the viewport, so it lines up with [`getBoundingClientRect()`](https://developer.mozilla.org/en-US/docs/Web/API/Element/getBoundingClientRect), which measures in viewport coordinates. `pointer-events: none` lets clicks through to the page, and `aria-hidden` keeps it away from screen readers. The portal is why `react-dom` is a peer dependency.

To draw, it reads the circuit's [registry](circuit-store.md#connections-the-registry): `wirePaths()` lists every wire with a connection, `connections(wire)` lists what's on each one, and `measure(wire)` gives its power and signal. Each element is measured, in page order (connections are listed in the order they connected, and an element added later can sit earlier in the page).

Things that can move an element or change a wire all ask for a new measurement:

- `probeAll`, for any wire's power, signal, or edge.
- `probeConnections`, for elements connecting and disconnecting.
- `scroll`, listened for in the capture phase, because scroll events don't bubble and a scroll inside any scrolling element would otherwise go unheard.
- `resize`.

Many of these can arrive in one frame, so they share one [`requestAnimationFrame`](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame): the first schedules it, the rest find it scheduled, and the frame measures once. `GOverlay` is only rendered while open, so it only measures while showing; closing it runs the effect's cleanup, which cancels the frame and detaches everything.

An element that moves without any of these (a CSS animation mid-flight, an image loading above it) is redrawn at the next one. The edge settling at the end of a transition is a wire change, so a panel that slides open is redrawn where it lands.

## Layout

[`layout.ts`](../../src/overlay/layout.ts) is pure: boxes in, drawing out, no DOM. That's why it can be tested exactly, where jsdom would measure every element as `0 × 0`.

For one wire, `layoutWire` takes its power, signal, and connections (each with a box, or `null` for a part with no element) and returns:

- **`boxes`**: the visible elements' boxes, each surrounded by a dotted line, 1px outside its edges (`outline`). An element with no size (`display: none`, a closed panel) is left out.
- **`points`**: each box's center, joined in order. That's the wire.
- **`text`**: the wire path, plus the signal when it carries one: `theme: dark`.
- **`textAt`**: where the text goes, halfway along the wire **by length**. For three points where the first segment is 30 long and the second 10, halfway is 20 along the first segment, not at the middle point.
- **`chips`**: a label for each connection without an element, stacked beside the first box.

A wire with no visible element returns `null` and isn't drawn.

| Test                                                         | Checks                                                |
| ------------------------------------------------------------ | ----------------------------------------------------- |
| `joins the centers of the wire’s elements…`                  | points are box centers, in the order given            |
| `leaves out elements that take up no space`                  | hidden elements drop out                              |
| `stacks virtual parts as chips beside the first element`     | chip positions                                        |
| `measures by length, not by the number of points`            | the halfway walk                                      |
| `opens with the chord, drawing each wire…` (overlay.test)    | the whole path: chord, lazy load, measure, draw       |
| `redraws when a wire changes`                                | the probes are attached                               |
| `leaves the chord to the page when the page claims it first` | `defaultPrevented`, and the `preventDefault` it calls |
| `opens and closes with any switch on the /g-overlay wire…`   | the wire: a switch and the chord share one state      |
| `takes another wire`                                         | `overlay={{ wire }}`                                  |

Powered wires are solid and glow (a `drop-shadow` filter in `currentColor`); unpowered ones are dotted. Either way they're 1px wide, with a light at each element that's filled while powered. Dots and lines are placed on whole pixels, so they stay sharp. Labels are drawn with a halo in [`Canvas`](https://developer.mozilla.org/en-US/docs/Web/CSS/system-color), the page's background system color, using `paint-order: stroke`, so they read on light and dark pages alike.
