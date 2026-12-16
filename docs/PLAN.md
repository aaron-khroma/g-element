# GElement Implementation Plan (v0.1)

> Companion to [SPEC.md](SPEC.md). The spec says _what_ GElement is; this says _how_ v0.1 gets built. It covers Phase 2 of the Style Eyes plan (`styleeyes-landpage/the-plan.md`, Nov 23 – Dec 4): the circuit store, the React layer, the starter parts `GSwitch`, `GRotary`, `GDemux`, and `GHold`, the `dismiss` / `focusin` / `noscroll` / `inert` configs, the Tailwind variants, overlay v0, and Storybook.
>
> **Clean-room rule:** QElement (`starforge-quasar`) was studied for _behavior_ only. Nothing here is derived from its code.

## 1. Decisions

Settled with Aaron on 2026-11-12. Items marked **(spec)** change SPEC.md, which has been updated to match.

| #   | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G1  | **Wire model: latch + drivers.** A wire is on while its _latch_ is set or any _driver_ is active. Latching writes (toggles, set/reset, rotary, `circuit.power`) are last-write-wins. Momentary drivers (hover triggers, `GHold`, relays, triode outputs) are ORed in. **(spec)**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| G2  | **Headless hooks first.** Each part is a hook (`useGSwitch` …) returning props to spread. Components (`<GSwitch as / asChild>`) are thin sugar over them. A virtual part is a hook used in your own component, or a logic-only component that renders `null`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| G3  | **Receivers are hook/ref spreads** (`useReceiver(wire)`, `<GReceiver asChild>`). React renders the `data-g-*` attributes, so the prerendered HTML is correct. There is no DOM scanning. **(spec: README example)**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| G4  | **Configs are typed props**, each `true` or a breakpoint scope: `<GSwitch dismiss focusin noscroll="max-md">`. `trigger` stays a string mini-language.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| G5  | **Edges are per-wire and synchronized.** A wire stays `rising`/`falling` until every connected receiver finishes its transition, with a timer fallback. **(spec)**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| G6  | **Starting state is circuit-only.** `powered` and the initial `signal` are declared on `<GCircuit wires>` (or `<GDevice wires>`), never on parts. **(spec)**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| G7  | **Buses are circuit-level** too: `<GCircuit buses={{ nav: { wires: [...], pullup: 'program' } }}>`. **(spec)**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| G8  | **Breakpoints use Tailwind semantics.** Stacked prefixes AND together (`md:max-lg:click`). Space-separated entries are independent and additive, and an unscoped entry always applies. **(spec)**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| G9  | **Wire paths are path-style.** Inside `<GDevice name="case-study">`, `wire="gallery"` is the bundled wire `case-study/gallery`, and `wire="/theme"` is the app's `theme`. Unprefixed names are always bundled into the nearest device. **(spec)**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| G10 | **One power signal.** Power and signal are two properties of one thing: power is _whether_ a wire is sending, and the signal is the _shape_ of what it sends. Every write sends both (a latch or a driver, each with an optional signal), so a wire carries a signal only while powered. Settled with Aaron on 2026-11-20, after reviewing QElement's newer `key` components (`q-key`, `q-history`, `q-search`). **(spec)**                                                                                                                                                                                                                                                                                                                                                                                                        |
| G11 | **The parts are complete when they cover the WAI-ARIA patterns.** Every pattern in the [ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/patterns/) should be buildable from parts and configs, with the roles, states, and keyboard behavior the pattern specifies. Patterns that are plain HTML with no state need nothing. §5 tracks coverage. Set by Aaron on 2026-11-20.                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| G12 | **Voltage, the third aspect of the power signal.** Power (a boolean) is _whether_ a wire is sending, the signal (a string) is the _shape_ of what it sends, and the voltage (a number) is _how strong_ it is. A write sends voltage alongside power, and it follows the signal's rules: the newest active driver's voltage wins, else the latch's; it's `null` while off and held through falling. It's stored from 0 to 1, so receivers can use `--g-voltage` in CSS directly. A wire can declare a `range` and `step` in its schematic (`volume: { range: [0, 100], step: 1 }`), so every part on it converts to the same units for `aria-valuenow` and displayed values. Power stays separate, so a control at its minimum is still on. Additive, so it waits until after v0.1 with `GFader`. Settled with Aaron on 2026-11-21. |

**Proposed defaults (my calls; override any of these in review):**

| #   | Proposal                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P1  | **Trigger arity picks latch or driver.** A single event (`click`) does the part's latching action. A pair (`mouseleave\|mouseenter`) drives momentarily: the on-event asserts a driver, and the off-event releases it. This one rule covers toggles, hover menus, and the tagline.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| P2  | **`circuit.power(wire, false)` trips the wire** (also `circuit.trip(wire)`). It clears the latch _and_ cuts active drivers until they're re-asserted. That's what `dismiss` and bus exclusion need: Escape closes a hover menu even while the pointer is still over it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| P3  | **Signals are `string \| null`.** They project to `data-g-signal` and `g-signal-[…]:`, and stay JSON-safe for gridmap content. An index is written as `"2"`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| P4  | **Part hooks are prefixed `useG*`** (`useGSwitch`, `useGRotary`, `useGSwitchboard`, `useGHold`) so they never collide with the reader hooks `usePower`, `useSignal`, and `useEdge`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| P5  | **The library ships no animation presets.** `GDemux` drops the spec example's `transition="rise-fade"`, and the tagline's rise-and-fade is styled in the landpage with `g-rising:` / `g-falling:` classes. This keeps QElement's "unopinionated" rule.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| P6  | **The overlay is on by default, everywhere, and loaded on demand.** Like the browser's dev tools, anyone can open it on any site built with GElement, production included, to see the circuit at work: `<GCircuit>` listens for a key chord (`Alt+Shift+G`), and the first press loads the overlay with a dynamic `import()`, which app bundlers split into its own chunk, so visitors who never press it never download it. `overlay={false}` removes the listener, for apps that keep their wiring private or want the chord for something else, and `overlay={{ chord }}` changes it. Its color is a CSS variable, `--g-overlay-color`, which the landpage sets to spinel, because the library knows nothing about the brand. Replaces a separate dev-only `./overlay` entry; settled with Aaron on 2026-12-11. **(spec)** |
| P7  | **Interrupted edges reverse immediately** (`rising → falling`). There is no lockout like `q-dialog`'s. CSS transitions reverse naturally from wherever they are. MElement can add a lockout if the matrix needs one.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| P8  | **Hooks outside `<GCircuit>` throw.** There's no implicit global store, because prerendering needs a fresh circuit per render.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |

## 2. The wire, precisely

Every wire holds:

```ts
type Signal = string | null;
type Edge = 'off' | 'rising' | 'on' | 'falling';

interface Measurement {
	readonly powered: boolean; // latch || any active, uncut driver
	readonly signal: Signal; // newest active driver's signal, else the latch's; null while off, held through `falling`
	readonly edge: Edge;
	readonly everPowered: boolean; // replaces QElement's `loadin`: render media once this is true
}
```

**Resolution rules** (all in `core/`, all unit-tested):

1. **Power** = `latch || drivers.some(active && !cut)`.
2. **Signal** = the signal of the most recently asserted active driver that carries one, else the latch's signal (G10). The tagline works this way: hovering a verb drives `websites`, and leaving releases it, so the wire powers off and `GDemux` shows its fallback.
   - **Only a powered wire carries a signal.** When power falls, the signal stays readable for the whole `falling` edge, so the outgoing output can animate out with its content. It reads `null` once the edge settles to `off`.
   - **Latching with a signal takes over.** `toggle(wire, { signal })` turns the wire off only if it's on _with that signal_. If it's off, or on with another signal, it latches on with this one. So switches with different signals on one wire act as tabs, with no group needed.
3. **Release delay.** `release(wire, driver, { delay })` keeps the driver active for `delay` ms. Re-asserting within that window cancels the release. This is `GHold`'s and hover intent's mechanism.
4. **Sustain-only drivers** (`GHold`) count only if the wire was already on when they asserted. A hold can keep a wire on, but never turn it on. That's QElement's `sustain` contract.
5. **Trip** (P2). `trip(wire)`, or `power(wire, false)`, clears the latch and marks every active driver `cut`, like a breaker. A cut driver stops counting until it's released and asserted again.
6. **Buses.** When any member's power rises, every other member is tripped. Deciding this is bus _arbitration_. When the last member's power falls and the bus has a `pullup`, the pullup's latch is set. At creation, the pullup starts on unless another member is declared `powered`. Two members declared `powered` is a dev error.
7. **Edges.** A power change sets `rising` or `falling` and starts a new edge _generation_. Participants (receivers with transitions) call `const done = circuit.holdEdge(wire)` during commit. The edge settles to `on`/`off` when every hold of the current generation is done. Core waits one frame before settling an edge with no holds, so receivers get a chance to register. A reversal starts a new generation, and stale `done` calls are ignored. An edge is judged once per operation, so power that flips and flips back (a pullup re-latching) starts none, and wires powered by a schematic as it installs start settled, so starting states never animate.

`data-g-power` follows power **immediately**, and `data-g-edge` follows the phase. So `g-on:` matches during `rising` and `on`, and `g-falling:` is what keeps a closing element visible while it animates out (`hidden g-on:block g-falling:block`), as `power-down` did.

## 3. `core/` (no React, no DOM)

```
src/core/
├── circuit.ts       createCircuit(): latch, drivers, signal, buses, edges (generations and holds), probes
├── names.ts         resolveWirePath(wireName, devicePath): '/theme' → 'theme', 'gallery' + 'case-study' → 'case-study/gallery'
├── trigger.ts       parseTrigger('max-md:click md:mouseleave|mouseenter') → TriggerEntry[]
├── scope.ts         parseScope('md:max-lg') → media query '(width >= 48rem) and (width < 64rem)'
├── registry.ts      connections: which parts, inputs, and receivers sit on each wire (for the overlay and aria-controls)
└── index.ts
```

**API sketch** (replaces the scaffold's `drive(wire, partial)`; the existing test is rewritten):

```ts
interface Schematic {
	wires?: Record<string, { powered?: boolean; signal?: string }>; // a signal needs powered: true
	buses?: Record<string, { wires: string[]; pullup?: string }>;
}

interface Circuit {
	// Reading
	measure(wirePath: string): Measurement; // frozen and identity-stable until it changes (useSyncExternalStore-safe)
	probe(wirePath: string, probe: () => void): () => void; // returns detach
	probeAll(probe: (wirePath: string) => void): () => void; // overlay

	// Latching writes (the spec's escape hatch is `power`)
	power(wirePath: string, on: boolean, opts?: { signal?: string }): void; // false = trip (P2)
	trip(wirePath: string): void;
	toggle(wirePath: string, opts?: { signal?: string }): void; // takes over a wire on with another signal (rule 2)

	// Momentary drivers
	drive(wirePath: string, driver: symbol, opts?: { signal?: string; sustainOnly?: boolean }): void;
	release(wirePath: string, driver: symbol, opts?: { delay?: number }): void;

	// Edges
	holdEdge(wirePath: string): () => void;

	// Schematics (GCircuit at creation, GDevice at render; reference-counted)
	install(schematic: Schematic): () => void; // returns uninstall

	// Registry
	connect(wirePath: string, c: { kind: 'part' | 'input' | 'receiver'; label: string; element?: unknown }): () => void;
	connections(wirePath: string): readonly Connection[];
	probeConnections(probe: (wirePath: string) => void): () => void; // overlay redraws
	wirePaths(): readonly string[]; // every wire with a connection; the same array until it changes
}

createCircuit(schematic?: Schematic, env?: { setTimeout; clearTimeout; requestFrame; cancelFrame }): Circuit;
```

`env` makes timers injectable, so core tests run deterministically and core never touches `window`.

**Trigger grammar** (G8, P1):

```
trigger := entry (' ' entry)*
entry   := scope* action
scope   := ('max-')? breakpoint ':'
action  := event                  // latching: the part's primary action
         | event '|' event        // momentary: off-event | on-event
```

**Keeping core pure:** ESLint `no-restricted-imports` (react) and `no-restricted-globals` (`window`, `document`, …) for `src/core/**`, plus a `tsconfig.core.json` with `lib: ["ES2023"]` (no DOM) run in `typecheck`.

## 4. `react/`

```
src/react/
├── GCircuit.tsx      creates the circuit once (useState) from props: wires, buses, breakpoints; listens for the overlay's chord
├── GDevice.tsx       name + wires + buses; installs its schematic during render (SSR) and in an effect (StrictMode re-mount)
├── context.ts        the board (circuit, breakpoint media, scroll lock, device installs) + current device path
├── hooks.ts          useCircuit, useWire, usePower, useSignal, useEdge, plus internal useScope and useConnections (useSyncExternalStore + getServerSnapshot)
├── receiver.tsx      useReceiver, <GReceiver>: projection + edge participation
├── settle.ts         transition tracking for edges (see below)
├── media.ts          breakpoint store: scope → MediaQueryList, read at event time, subscribable
├── listeners.ts      attaches native listeners for trigger strings via the ref callback
├── slot.tsx          minimal asChild Slot (merge props + refs; React 19 `props.ref`)
├── configs/          dismiss.ts, focusin.ts, noscroll.ts
└── parts/            input.tsx and press.ts (shared by inputs), switch.tsx, switchboard.ts, rotary.tsx, hold.tsx, demux.tsx (+ set/reset, relay, triode later)
```

**Listeners are native, attached in the ref callback** (React 19 ref cleanup), not React `on*` props. Any DOM event name works (`focusin`, `pointerenter`, custom events), and breakpoint scopes are checked with `MediaQueryList.matches` when the event fires. Nothing is re-bound on resize. Disabled inputs are skipped.

**Projection.** `useReceiver(wire, opts)` returns:

```ts
{ ref, 'data-g-power': 'on' | 'off', 'data-g-edge': Edge, 'data-g-signal'?: string, inert?: true }
```

`opts.inert` is `true` (inert while off or falling) or a scope (`'max-md'`). An unscoped `inert` is in the prerendered HTML. A **scoped** one can't be known at prerender, so it's applied after hydration. Hiding should come from CSS, so this only affects the moment before hydration.

**Edge settling (`settle.ts`).** On edge start, each receiver's layout effect reads `getComputedStyle` (`transition-duration` + `transition-delay`, and `animation-*`). If the longest is 0, it doesn't hold the edge. Otherwise it takes a hold and releases it on the first of:

- `transitionend`/`animationend` with `event.target === event.currentTarget` (descendants' transitions bubble; this was a lesson from `q-dialog`) for the longest-running property, or
- a fallback timer at the computed duration + 50 ms.

Reduced motion needs no special case: `motion-reduce:transition-none` gives 0 ms, so edges settle on the next frame.

**Prerender and hydration rules:**

- `GCircuit` creates the circuit from its schematic during render, so the static HTML reflects `powered`, `signal`, and pullups (G6, G7).
- `GDevice` installs its schematic during render, so its subtree prerenders correctly. Reading a bundled wire from _outside and above_ its device can't be prerender-correct. Nothing warns about it yet (Q5).
- Anything browser-dependent (breakpoint scopes, `aria-controls` ids, the overlay) appears after hydration.

## 5. Parts

All hooks take wire names, resolve them to wire paths at render (bundled into the current device), and register their input element in the registry via the returned `ref`.

| Part (hook → component)                | Returns / renders                                                               | Latching action                        | Momentary (`off\|on`)                                 | ARIA                                                                                                                                                                                                                       |
| -------------------------------------- | ------------------------------------------------------------------------------- | -------------------------------------- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useGSwitch` → `GSwitch`               | `{ inputProps, state }`                                                         | toggle, with its `signal` if given     | drive power, with its `signal` (the tagline's verbs)  | `aria-pressed` (default). `aria="expanded"` (implied by `dismiss`) → `aria-expanded` + `aria-controls`. `aria="switch"` → `role="switch"` + `aria-checked`. `aria="none"` → nothing, for hover links and tooltip triggers. |
| `useGRotary` → `GRotary` + `GPosition` | `{ groupProps, positionProps(pos), previousProps, nextProps, position, state }` | previous/next step through `positions` | (n/a)                                                 | `radiogroup` + `radio`/`aria-checked`, or `aria="tablist"`; arrow keys and roving tabindex come from `useGSwitchboard` (wraps by default), with focus selecting. Previous/next are plain buttons with labels.              |
| `useGHold` → `GHold`                   | `{ holdProps }`; pairs with `GSwitch`'s `releaseDelay`                          | (n/a)                                  | sustain-only driver, `release` delay (default 300 ms) | none                                                                                                                                                                                                                       |
| `GDemux` + `GOutput`                   | a receiver box powering the outputs that match the signal, sized to fit them    | (n/a: a receiver)                      | (n/a)                                                 | falling outputs are `inert`; `aria-live` and `aria-hidden` pass through to the box                                                                                                                                         |
| `GSet` / `GReset`, `GRelay`, `GTriode` | later (cheap on G1: relay and triode are derived drivers that render `null`)    |                                        |                                                       |                                                                                                                                                                                                                            |

**Components:** input parts render a `<button type="button">` with `inputProps` by default, another element with `as`, or merge them into the single child with `asChild`. A non-native element gets `role="button"`, `tabIndex={0}`, and Enter/Space activation. Logic-only parts (`GRelay`, `GTriode`) render nothing.

**A switch's pressed state.** With a `signal`, a switch reads as pressed (`aria-pressed`, its own `data-g-power`) only while its wire is on _with its signal_. Without one, it's pressed whenever the wire is on.

**`GDemux` detail** (a demultiplexer: it routes the wire's power to one of its outputs). It covers QElement's `q-message`, `q-replace` and `q-swap` targets, `q-fold`, and `q-swapbox`.

- **Outputs.** Children are outputs, each keyed by a signal: `<GOutput signal="websites">`. The output matching the wire's signal is powered. One without a `signal` is powered whenever the wire is, so a single unkeyed output is a fold. For arbitrary signals, `children` can instead be `(signal) => ReactNode`, which renders the signal's text by default. `fallback` is shown while the wire is off.
- **Edges per output.** On a signal change, the old output falls while the new one rises, at the same moment. The old one stays mounted with `data-g-edge="falling"`; the new one mounts in a pre-frame state and gets `data-g-edge="rising"` on the next frame. Both reuse `settle.ts`, scoped to the _output_, not the wire (a signal change isn't a power edge). Outputs share one grid cell, so they can cross-fade in place.
- **Fitting.** `fit="height" | "width" | "both"` sets `--g-fit-height` / `--g-fit-width` on the box to the largest powered output's layout size (an incoming output counts from its first frame, an outgoing one doesn't), for CSS to transition, and a `ResizeObserver` re-fits when content changes. With no powered output, it fits to 0. For width, outputs lay out at `width: max-content` (or a width the author gives them), since an output's height depends on its width; otherwise text reflows while the box animates.

**After v0.1** (accounted for, not built; nothing on the landpage needs them):

| Part                 | From                          | What it does                                                                                                                                                                                                                            |
| -------------------- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GKeypad`            | `q-key`                       | A text field whose trimmed value is its signal, powered while non-empty. Debounced (300 ms default), with an optional clear button; a prefilled value sends on first focus. Its own part: typing shares only the sending with a switch. |
| `GRecorder`          | `q-history`                   | Records the signals arriving on its wire (namespaced in `localStorage`, deduplicated ignoring case and spacing, up to a limit) and renders them; each entry can be a `GSwitch` that sends its signal again. Appears after hydration.    |
| `useGLoad` / `GLoad` | `q-dialog` `ajax`, `q-search` | Loads data for a signal (a URL or a term): aborts stale requests, caches per signal (least recently used, capped), and exposes loading, error, and retry. Loaded content becomes `GDemux` outputs.                                      |

`GKeypad` and a `GLoad` of results will also need listbox wiring between them (arrow keys and Enter relayed from the field, `aria-expanded` and `aria-activedescendant` on it), as `q-key` does for `q-search`.

### ARIA coverage (G11)

The rubric for the final set of parts: each [APG pattern](https://www.w3.org/WAI/ARIA/apg/patterns/) and what builds it. **v0.1** means the planned parts and configs cover it (sometimes with a small ARIA mode added); **later** means the after-v0.1 parts above; **proposed** means a part or config listed below.

| Pattern                   | Built from                                                                                                                                                                                                                                           | Status              |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| Accordion                 | A `GSwitch aria="expanded"` per header, each powering a one-output `GDemux fit="height"`. A bus makes it single-open. Arrow keys between headers (optional in the APG) take `GSwitchboard`.                                                          | v0.1                |
| Alert                     | A receiver with `role="alert"`, or `GDemux live="assertive"`.                                                                                                                                                                                        | v0.1                |
| Alert and message dialogs | The modal dialog, with `role="alertdialog"` on the receiver.                                                                                                                                                                                         | proposed (`modal`)  |
| Breadcrumb                | Links with `aria-current="page"`.                                                                                                                                                                                                                    | plain HTML          |
| Button                    | A `<button>`. A toggle button is `GSwitch`.                                                                                                                                                                                                          | v0.1                |
| Carousel                  | `GRotary` (a tablist, or prev/next) stepping a `GDemux` of slides. That much works in v0.1. Auto-rotation needs `GClock`, paused by a `GSwitch` and by hover or focus inside.                                                                        | proposed (`GClock`) |
| Checkbox                  | `GSwitch aria="checkbox"`. A parent checkbox's mixed state needs a ganged switch.                                                                                                                                                                    | proposed (gang)     |
| Combobox                  | `GKeypad` plus a popup listbox (`GSwitchboard` in active-descendant mode), with `aria-expanded` on the field. Remote options come from `GLoad`.                                                                                                      | later               |
| Dialog (modal)            | `GSwitch dismiss focusin noscroll` plus a receiver. Modal also needs focus kept inside, the rest of the page inert, and focus returned on close: a `modal` config, likely driving a native `<dialog>`'s `showModal()`.                               | proposed (`modal`)  |
| Disclosure                | `GSwitch aria="expanded"` plus a receiver or a one-output `GDemux`.                                                                                                                                                                                  | v0.1                |
| Feed                      | Articles from `GLoad`, `aria-busy` while loading, Page Up/Down between articles (a `GSwitchboard` mode).                                                                                                                                             | later               |
| Grid                      | `GSwitchboard orientation="both"` for two-dimensional focus; cell state is switches. Data grids are mostly app code.                                                                                                                                 | proposed            |
| Landmarks                 | Landmark elements.                                                                                                                                                                                                                                   | plain HTML          |
| Link                      | An `<a>`; `asChild` keeps a link a link.                                                                                                                                                                                                             | plain HTML          |
| Listbox                   | Single select: `GRotary aria="listbox"` (`aria-selected`). Multi-select: a `GSwitch aria="option"` per option, each on its own wire, inside a `GSwitchboard`.                                                                                        | proposed            |
| Menu and menubar          | A `GSwitchboard` (vertical for a menu, horizontal for a menubar, with typeahead) of items. A plain item acts and trips the menu wire (`GReset`); `menuitemcheckbox` is a `GSwitch`, `menuitemradio` a `GRotary aria="menu"`. Submenus use `cascade`. | proposed            |
| Menu button               | `GSwitch aria="expanded" dismiss focusin` with `aria-haspopup`. ArrowUp opens to the last item (`focusin="last"`).                                                                                                                                   | v0.1                |
| Meter                     | A receiver reading a wire's voltage (`--g-voltage`), or a native `<meter>`.                                                                                                                                                                          | proposed (G12)      |
| Radio group               | `GRotary`.                                                                                                                                                                                                                                           | v0.1                |
| Slider                    | `GFader`.                                                                                                                                                                                                                                            | proposed            |
| Slider (multi-thumb)      | A `GFader` per thumb, each on its own wire, bounded by the others' voltages.                                                                                                                                                                         | proposed            |
| Spinbutton                | `GFader aria="spinbutton"` with increment and decrement inputs and an editable value.                                                                                                                                                                | proposed            |
| Switch                    | `GSwitch aria="switch"`.                                                                                                                                                                                                                             | v0.1                |
| Table                     | Table elements. A sortable header's `aria-sort` can read a `GRotary`'s signal.                                                                                                                                                                       | plain HTML          |
| Tabs                      | `GRotary aria="tablist"` plus `GDemux` outputs as tab panels, linked by `aria-controls` and `aria-labelledby`. Selection follows focus by default; manual activation by config.                                                                      | v0.1                |
| Toolbar                   | A `GSwitchboard` around `GSwitch`es and `GRotary`s. With switches, the `useGSwitchboard` hook already builds one.                                                                                                                                    | proposed            |
| Tooltip                   | A `GSwitch` with a hover-and-focus trigger, a `GHold`, and a receiver with `role="tooltip"`, and `dismiss` for Escape. Until the `describedby` mode, `aria-describedby` is written by hand.                                                          | v0.1                |
| Tree view                 | A vertical `GSwitchboard` (Right and Left expand and collapse) with `GSwitch aria="expanded"` on parent nodes.                                                                                                                                       | proposed            |
| Treegrid                  | Tree view plus grid.                                                                                                                                                                                                                                 | proposed            |
| Window splitter           | `GFader` with `role="separator"`; its voltage sets the pane's size.                                                                                                                                                                                  | proposed            |

**Proposed parts** (working names, not scheduled):

- **`GSwitchboard`** (`useGSwitchboard`): composite keyboard navigation. A group is one tab stop, and arrow keys move focus among its inputs (roving tabindex, or `aria-activedescendant` when focus stays in a field). Options: orientation (`horizontal`, `vertical`, `both`), wrapping, Home/End, and typeahead. It holds no wire. It covers toolbar, menu, menubar, listbox, tree, grid, and accordion arrows. **Phase 2 built the hook** (horizontal and vertical, wrapping, Home/End), because `GRotary` is a switchboard whose focus also selects. Two-dimensional focus, typeahead, active-descendant mode, and the `GSwitchboard` component come later.
- **`GFader`**: a continuous control that sets a wire's voltage (G12) across its range by its step, with arrow keys, Page Up/Down, Home/End, and pointer dragging. It covers slider, multi-thumb slider, spinbutton, and window splitter, and a meter reads its wire.
- **`GClock`**: steps a wire's signal through positions at an interval while its own wire is powered, pausing while held or while focus is inside its receivers. It covers the carousel's auto-rotation.
- **A ganged switch** (`GSwitch gang="toppings"`, or its own part): one input that switches every wire on a bus together, reading `aria-checked="mixed"` while only some are on.

**Proposed configs:** `modal` (for dialogs); `GSwitch` ARIA modes `checkbox`, `option`, `menuitem`, `menuitemcheckbox`, and `describedby`; `GRotary` modes `listbox` and `menu` (`tablist` is built); `focusin="last"`; and `GDemux live="assertive"`.

## 6. Configs: QElement → GElement

| QElement                                            | GElement v0.1                                                                                                                                                                                                                                                                                                                                                                                                                                       | When    |
| --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| `dismiss`                                           | `GSwitch` prop. Escape in the input or any receiver on the wire → trip, refocus the input. Focus leaving input + receivers (checked in the next frame) → trip without refocus. Guards carried over as _behavior_: ignore while a pointer is down on the input (Safari/Firefox don't focus clicked buttons), treat focus returning to the input as inside, and do nothing if the wire is already off (so nested panels don't close their ancestors). | Phase 2 |
| `focusin`                                           | `GSwitch` prop. When the switch powers its wire on, after commit (so `inert` is gone), focus the first tabbable descendant of the first receiver in DOM order, skipping `tabindex="-1"`, with `preventScroll`. A receiver transitioning `visibility` in refuses focus for a frame or two, so it retries each frame while the wire rises, unless focus has moved elsewhere.                                                                          | Phase 2 |
| `noscroll`                                          | `GSwitch` prop (`true` or a scope). A claim is tied to the **wire's power**, not the part instance, so any power-off path releases it (the `q-dialog` leak can't happen). One lock per board sets `documentElement` overflow while any claimed wire is on (or still falling) and its scope matches, and re-evaluates on breakpoint changes.                                                                                                         | Phase 2 |
| `notab`, `tabhide`                                  | `useReceiver(wire, { inert })`, `true` or a scope                                                                                                                                                                                                                                                                                                                                                                                                   | Phase 2 |
| `loadin`                                            | `everPowered` in wire state: the consumer renders media once it's true                                                                                                                                                                                                                                                                                                                                                                              | Phase 2 |
| `store`                                             | wire spec `{ store: 'local' \| 'session' }`, restored after hydration (one re-render; documented flash). Unused by the landpage, whose theme deliberately starts fresh on every visit.                                                                                                                                                                                                                                                              | Later   |
| `cascade`                                           | wire spec `{ parent: 'menu' }`: tripping a parent trips its children                                                                                                                                                                                                                                                                                                                                                                                | Later   |
| `scrollto`                                          | `GSwitch` prop, `scrollIntoView({ block: 'nearest' })` on the first receiver                                                                                                                                                                                                                                                                                                                                                                        | Later   |
| `fliptext`, `checkbox`, `switch`, `anim`            | Replaced by rendering from `usePower` and by `aria="switch"`; SVG animation is CSS's job                                                                                                                                                                                                                                                                                                                                                            | Dropped |
| `link`, `sync`, `nomodal`, `onlyadd`, `closedialog` | App or Shopify specific. Use a real `<a>`, or app code with `useCircuit()`.                                                                                                                                                                                                                                                                                                                                                                         | Dropped |

## 7. Breakpoints and Tailwind

- **Values:** read `--breakpoint-*` from `:root` on mount if they're emitted (Tailwind 4 only emits unused theme variables under `@theme static`). Otherwise use Tailwind's defaults (`sm` 40rem … `2xl` 96rem), and `<GCircuit breakpoints>` overrides both. Queries use range syntax: `md` → `(width >= 48rem)`, `max-md` → `(width < 48rem)`.
- **Variants:** `@plugin "@styleeyes/g-element/tailwind";` registers `g-on`, `g-off`, `g-rising`, `g-falling` (`addVariant`) and `g-signal-[…]` (`matchVariant`), all matching **the element itself**. Tailwind 4 composes them with its own `group-*`, `peer-*`, `in-*`, and `not-*`, so `in-g-on:rotate-180` styles a chevron inside a powered button. The plugin is written in TypeScript and emitted by `tsc`, like the rest of the library, which has no bundler. It imports only types from `tailwindcss`, so the built file loads nothing from it, and `tailwindcss` stays an optional peer dependency. A bundler would only be needed for CSS that must be compiled; a finished stylesheet (a CSS-only variant file, say) can ship as-is through `files` and `exports`.

## 8. Overlay v0

`<GCircuit overlay>`, on by default (P6):

```
src/overlay/
├── chord.ts         parseChord('Alt+Shift+G'), matchesChord(chord, event), by `event.code`, since Alt changes `event.key` on macOS
├── layout.ts        connections + their boxes → wire lines, signal labels, virtual-part chips (pure, no DOM)
└── GOverlay.tsx     the portal, the probes, and rAF-batched measuring (loaded by `react/overlay.tsx` with `lazy`)
```

- `GCircuit` adds only the chord listener, after hydration. The first press `import()`s `GOverlay` and shows it; later presses toggle it. Nothing renders in a prerender.
- It uses a portal into `document.body`: one fixed, `pointer-events: none` SVG over the viewport, hidden until the chord toggles it.
- It reads `circuit.connections()` and `probeAll()`. For each wire, it draws a polyline linking the centers of its connected elements' bounding boxes in DOM order. Powered wires glow, and the signal is printed at the midpoint.
- Virtual parts (no element) are drawn as chips next to their first connected element.
- It re-measures on scroll, resize, and wire changes (rAF-batched), and only while visible.
- `--g-overlay-color` sets the color (the landpage maps it to spinel).

## 9. Package, tooling, tests

- **Exports:** `.` (core + react), `./core`, and `./tailwind`. The overlay has no entry of its own: `GCircuit` loads it as a separate chunk (P6). Peers: `react ^19` and `react-dom ^19` (the overlay's portal), both optional for `./core`, and `tailwindcss ^4` (optional, for the plugin).
- **Dev dependencies:** `react-dom`, `@testing-library/react`, `jsdom`, and `tailwindcss` (to compile the plugin's variants in tests) are in. Storybook 11 (Vite builder, dev-only, so the library build stays `tsc`) brings its a11y, docs, and Vitest addons, Playwright, `@tailwindcss/vite`, and the demo's fonts. `@testing-library/user-event` turned out unnecessary: tests use `fireEvent` and real `focus()` calls.
- **Tests:**
  - `core/`: pure unit tests with an injected `env` (fake clock and frame). They cover every resolution rule in §2, including bus/pullup, trip, sustain-only, release delays, edge generations, and name resolution.
  - `react/` in jsdom: hooks, projection, listeners, configs, and the settle fallback path (jsdom has no transitions, so `getComputedStyle` is stubbed).
  - **Prerender tests:** `renderToString` of real trees, asserting that `data-g-*`, `inert`, and pullups are in the HTML.
  - **Storybook:** every part gets a story, plus the a11y addon and interaction tests in a real browser (focus, transitions, reduced motion). The tagline demo is the Phase 2 exit story.
- **CI:** the `check` job, plus a `stories` job that runs every story in Chromium, with and without reduced motion, and builds the Storybook.

## 10. Build order

Each step is one PR into `prime`, with a changeset where behavior changes. All eight are merged, and `0.1.0` is on npm.

1. **`core`: the wire.** (#3) Latch, drivers, signal resolution, trip, release delays, sustain-only, schematics, buses and pullup, `env` injection, and the core purity lint. Rewrites the scaffold test.
2. **`core`: edges, names, triggers, scopes, and the registry.** (#4)
3. **`react`: foundation.** `GCircuit`, `GDevice`, reader hooks, `useReceiver`/`GReceiver`, `settle.ts`, `media.ts`, `listeners.ts`, `Slot`, and prerender tests. (#5)
4. **Parts:** `GSwitch` (with signals, after the core change in G10), `GHold`, `useGSwitchboard`, `GRotary` (built on it, so the landpage's theme switcher works with arrow keys), `GDemux`. (#6)
5. **Configs:** `dismiss`, `focusin`, `noscroll`, scoped `inert`, and `aria="expanded"`. (#7)
6. **The Tailwind plugin.** (#8)
7. **Overlay v0.** The registry's `wirePaths()`, the chord, the layout, `GOverlay`, and `<GCircuit overlay>`. (#9)
8. **Storybook:** a device for each pattern v0.1 covers, the tagline included, on one demo page laid out on Gridiv's grid; also `GSwitch aria="none"`, which the tagline's links and the tooltip need. The devices ship as `@styleeyes/g-element/demo` (showcase code, not API), so the Style Eyes site places the same ones on its own grid. Then the `0.1.0` release.

**Exit (from the landpage plan):** `@styleeyes/g-element@0.1.0` is published, and the tagline demo (verb hover → `GDemux`) works in Storybook with keyboard and reduced-motion support.

**Landpage follow-ups this unlocks:** the `theme` wire (`<GCircuit wires={{ theme: { powered: true, signal: 'auto' } }}>`, plus an app effect that maps the signal onto `<html data-theme>` and keeps the inline head script for the first paint), the header's mobile menu (`GSwitch dismiss focusin noscroll="max-md"`), and MElement (Phase 3), built on `useGSwitch`/`useGRotary` with faces as inputs and its own edge settling.

## 11. Open items (not blocking v0.1)

| #   | Item                                                                                                                                                                                                                                   | Needed by    |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| Q1  | **Typed wire names:** a `Register` interface (the TanStack Router pattern), so `wire="mnu"` is a type error in apps that opt in                                                                                                        | Nice-to-have |
| Q2  | **Document-level inputs** ("a key" in the spec's Input definition): e.g. `trigger="window:keydown"` with a key filter, which would give a bare `<GSwitch>` a real use                                                                  | When needed  |
| Q3  | **MElement hooks into edges:** confirm in Phase 3 that "matrix transition timing" works as `holdEdge` participants, not a core change                                                                                                  | Phase 3      |
| Q4  | **Gridmap schematics:** how Gridiv's JSON describes a gridmap's `wires`/`buses` for its `GDevice` (schema lives in Gridiv)                                                                                                             | Phase 5      |
| Q5  | **A dev warning** when a bundled wire is read from outside and above its `GDevice`, where prerendering can't know its starting state                                                                                                   | Nice-to-have |
| Q6  | **Escape for a hovered tooltip:** `dismiss` hears Escape only from the switch or its receivers, so it needs focus there. WCAG 1.4.13 wants a hovered tip dismissible without moving the pointer, which takes a document-level key (Q2) | Soon         |
