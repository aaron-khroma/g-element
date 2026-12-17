# The React layer

`src/react/` connects React components to the circuit store. The store already does the hard work (power, signals, buses, edges), so this layer has three jobs: give components a circuit to talk to, re-render them when the wires they read change, and connect elements to wires so CSS can style them and their transitions can hold edges.

This guide assumes the [circuit store](circuit-store.md) guide. Terms: a **board** is what `<GCircuit>` provides (the circuit, plus breakpoint queries and device bookkeeping); a **receiver** is an element connected to a wire.

## `<GCircuit>`: one circuit per tree

[`GCircuit.tsx`](../../src/react/GCircuit.tsx) creates the board in a [`useState`](https://react.dev/reference/react/useState) initializer and provides it through [context](https://react.dev/learn/passing-data-deeply-with-context):

- **Created during the first render**, not in an effect. Effects don't run when prerendering, so a circuit created in one would leave the static HTML in the wrong state. The initializer runs once, and the same board comes back on every later render.
- **Starting states only.** Later changes to `wires` and `buses` are ignored, like a form input's `defaultValue`. A new `key` starts over.
- **No global fallback.** Hooks outside a `<GCircuit>` throw ([`context.ts`](../../src/react/context.ts)). A module-level circuit would be shared by every request a server prerenders, leaking one visitor's state into another's page.
- **It hosts the overlay**, held open by the `/g-overlay` wire, which its key chord toggles, unless `overlay={false}`. See [the overlay guide](overlay.md).

## Reader hooks: `usePower`, `useSignal`, `useEdge`, `useWire`

[`hooks.ts`](../../src/react/hooks.ts) builds all four on [`useSyncExternalStore`](https://react.dev/reference/react/useSyncExternalStore), React's hook for reading state that lives outside React. It takes three functions:

| Argument            | Here                            | React's contract                                                        |
| ------------------- | ------------------------------- | ----------------------------------------------------------------------- |
| `subscribe`         | `circuit.probe(wire, onChange)` | Call `onChange` when the value may have changed; return an unsubscribe. |
| `getSnapshot`       | `read(circuit.measure(wire))`   | Return the same value (by `Object.is`) until it really changes.         |
| `getServerSnapshot` | the same function               | The value while prerendering and during hydration.                      |

Each hook reads one value (a boolean or a string), so a component that only shows power doesn't re-render when the signal changes. `subscribe` is wrapped in [`useCallback`](https://react.dev/reference/react/useCallback): a new function on every render would make React unsubscribe and resubscribe each time.

Hooks take **wire names**, and `useWirePath` turns each into the **wire path** the circuit uses, bundled into the nearest `<GDevice>`.

## `<GDevice>`: bundled wires with their own schematic

A **device** is parts and receivers working together on wires of their own. [`GDevice.tsx`](../../src/react/GDevice.tsx) resolves its name against its parent device's, provides that device path to everything inside, and installs its schematic with every wire, bus, and bus member bundled into it (`gallery` becomes `case-study/gallery`).

Installing has to happen **during render**, so the device's subtree prerenders with its starting states. Render-time side effects are normally off-limits because React may render a component more than once before it mounts (StrictMode does it on purpose in development). The device keeps them safe by keying its install on [`useId`](https://react.dev/reference/react/useId), which is the same across those extra renders, in a map on the board: a render installs only if that id hasn't installed yet. An effect uninstalls on unmount, and installs again on StrictMode's development-only remount.

## Receivers: `useReceiver` and `<GReceiver>`

[`receiver.tsx`](../../src/react/receiver.tsx) returns props to spread on an element: `data-g-power`, `data-g-edge`, `data-g-signal`, `inert` when asked, and a `ref`.

- **The ref** is a [ref callback](https://react.dev/reference/react-dom/components/common#ref-callback) that connects the element to the wire in the registry and returns a cleanup that disconnects it (React 19 runs a ref callback's returned function when the element detaches).
- **Edge holds.** A [`useLayoutEffect`](https://react.dev/reference/react/useLayoutEffect) runs when the edge becomes `rising` or `falling`. By then the new `data-g-edge` attribute is in the DOM, so the computed style shows the transition that attribute triggers, and the circuit's settling frame hasn't run yet. [`settle.ts`](../../src/react/settle.ts) reads the longest transition or animation from [`getComputedStyle`](https://developer.mozilla.org/docs/Web/API/Window/getComputedStyle) and holds the edge until its own `transitionend`/`animationend` (ignoring events that bubble up from descendants), or a timer at its computed length plus 50 ms. Nothing moving means no hold, so `motion-reduce:transition-none` needs no special case.
- **`inert`** makes the element [`inert`](https://developer.mozilla.org/docs/Web/HTML/Global_attributes/inert) while the wire is off: `true` everywhere, or a breakpoint scope (`inert="max-md"`) only there, as for a panel that's a hidden drawer on phones and always shown on desktops. An unscoped `inert` is in the prerendered HTML. A scoped one depends on the viewport, so it's read with `useScope`, whose server snapshot says only the empty scope applies: hydration matches the HTML, and the scoped answer arrives in the render right after.
- **`<GReceiver>`** renders a `div`, or with `asChild`, passes the props to its child through [`Slot`](../../src/react/slot.tsx).

## `Slot`: `asChild`

`Slot` clones its single child with merged props: the child's own props win, except that event handlers both run, class names join, styles merge, and both refs get the element. The merged ref is memoized, because a new ref callback on every render makes React detach and reattach it, which would disconnect and reconnect the receiver each time.

**Nesting parts.** Two parts can share one element by nesting with `asChild`: `<GReceiver wire="menu" asChild><GHold wire="menu" asChild><nav>…`. The outer `Slot` hands its ref to the inner part as a `ref` prop, and each part component merges that with its own ref through `useMergedRef`. Without it, the inner part's ref would replace the outer one, and the outer part would never be connected to its wire, though its attributes would still render.

## Triggers and breakpoints: `listeners.ts`, `media.ts`

Parts respond to trigger strings like `max-md:click md:mouseleave|mouseenter`.

- [`attachTrigger`](../../src/react/listeners.ts) adds native listeners with [`addEventListener`](https://developer.mozilla.org/docs/Web/API/EventTarget/addEventListener), so any DOM event name works. Each entry's breakpoint scope is checked when its event fires, so nothing re-binds on resize. Disabled inputs are skipped.
- `useTrigger` wraps it in a ref callback that stays the same while the trigger string does. Listeners call the latest handlers through a ref, so a part passing new handler functions every render doesn't re-attach anything.
- [`media.ts`](../../src/react/media.ts) answers scopes with [`matchMedia`](https://developer.mozilla.org/docs/Web/API/Window/matchMedia), one `MediaQueryList` per query. Breakpoints are Tailwind's defaults, then the page's `--breakpoint-*` variables, then `<GCircuit breakpoints>`.

## Parts

Parts come in two kinds. **Inputs** (`GSwitch`, `GRotary`, `GHold`) work a wire: each is a hook that returns props for its elements, plus a component that renders them. **Displays** (`GDemux`) only read a wire, so they're components without a hook. An input's hook returns props for each element it works (`inputProps` for a switch, `holdProps` for a hold, group, position, and step props for a rotary), and owns one driver, a `Symbol` created once per instance, so two inputs held on one wire are two independent drivers. The shared pieces are in [`input.tsx`](../../src/react/parts/input.tsx):

- **`useInputRef`** is the input's ref callback. It attaches the trigger listeners, makes a non-native element answer Enter and Space, connects the element to the wire as an `input`, and on detach releases the part's driver, so an input removed mid-hover can't hold its wire on.
- **`useInputRefs`** does the same for a part with one input per key, such as a rotary's positions. A click presses each one. The callbacks are built once for the list of keys, compared as a joined string, because a ref callback that's a new function every render makes React detach and reattach its element each time.
- **`InputElement`** renders a `<button type="button">`, another element with `as`, or its child with `asChild`. A non-native element gets `role="button"` and `tabIndex={0}` in the rendered HTML, and [`press.ts`](../../src/react/parts/press.ts) presses it as a button would: Enter on keydown, Space on keyup, without scrolling the page. A link with an `href` counts as native.

### `GSwitch`

[`useGSwitch`](../../src/react/parts/switch.tsx) works a wire's power, and sends its `signal` with it if it has one.

- **Latch and pulse.** A single trigger event calls `circuit.toggle`. An `off|on` pair calls `drive` and `release` with the switch's driver. Either way, the switch's signal goes with its power.
- **Release delay.** `releaseDelay` keeps a held switch's wire on that many milliseconds after it's let go, and holding it again in that time cancels the release. It's what lets the pointer cross from a hover switch to a `GHold` panel.
- **Signals.** Switches with different signals on one wire act as tabs. Pressing one takes the wire over, since `toggle` with a signal trips only a wire already sending it. Of several held switches, the newest one's signal wins, and letting go hands the wire back to the next. That's the home tagline: hovering a verb sends its word, and leaving shows the fallback.
- **Its own state.** The input shows the switch's state, not just the wire's. A switch with a signal is pressed only while the wire sends its signal. It reads `data-g-edge="falling"` as its signal goes out, because the signal is held through the falling edge. A switch whose signal is replaced by another goes straight to `off` with no falling edge, because the wire's power never fell. Animating between outputs belongs to the part that shows them.
- **ARIA.** `aria-pressed` by default; `aria="switch"` gives `role="switch"` and `aria-checked`; `aria="expanded"` (the default with `dismiss`) gives `aria-expanded`, plus `aria-controls` naming the wire's receivers that have an `id`. `aria="none"` adds nothing, for a hover link (where `aria-pressed` isn't allowed) or a tooltip's trigger. The others follow the pressed state, alongside `data-g-power` and `data-g-edge`.
- **Configs.** `dismiss`, `focusin`, and `noscroll` (below).

### `GHold`

[`useGHold`](../../src/react/parts/hold.tsx) keeps a wire on while its element is hovered or has focus inside it: QElement's `sustain`, as in a menu panel that stays open after the pointer leaves its button.

- **It sustains, never starts.** Its driver is `sustainOnly`, so it engages only if the wire was already on when the pointer or focus arrived. Hovering a closed menu's panel area doesn't open it.
- **Crossing the gap.** A hover switch with `releaseDelay` stays on while the pointer travels to the panel, and the hold engages on arrival. Leaving the panel lets go after the hold's own `releaseDelay` (300 ms by default), and coming back in time cancels it.
- **Hover and focus are tracked apart,** so a keyboard user's focus inside the panel keeps it held wherever the pointer goes. Focus moving between two elements inside counts as staying, by checking `relatedTarget`; that matters with no delay, where a release is immediate and the hold couldn't turn the wire back on.
- **A trip cuts it.** Escape or `circuit.trip` turns the wire off even while hovered, and it stays off until the hold is let go and engaged again on a powered wire.
- **Removed, it lets go at once,** as an input does.

### `useGSwitchboard`

[`useGSwitchboard`](../../src/react/parts/switchboard.ts) gives a group of inputs the keyboard focus of a [composite widget](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/#kbd_general_within): the group is one tab stop, and the arrow keys move focus between its items. It holds no wire. Parts build on it, and it's the base for the toolbar, menu, listbox, and tree patterns in the plan.

- **Roving tabindex.** One item renders `tabIndex={0}` and the rest `-1`, so Tab enters the group at one item and leaves at the next. The tab stop is the item focused last, or `current` when the group's owner decides it (a rotary's position).
- **Keys.** Home and End go to the first and last item. The arrow keys follow `orientation`: left out, both pairs work, as in a radio group. In right-to-left text, Left moves forward. With `wrap` (the default), moving past either end comes round to the other. A key the group uses is cancelled, so it never scrolls the page, even at a stopping end.
- **Items come from the DOM.** On a key, the group finds its items with `data-g-item`, in document order, so items can be wrapped in other elements. Items of a group nested inside it are left out, and a key a nested group already used isn't handled again. Disabled items, natively or with `aria-disabled`, are passed over.
- **`onMove`** reports each keyboard move, so a part can act on focus, as a rotary does.

### `GRotary`

[`useGRotary`](../../src/react/parts/rotary.tsx) works a wire's signal through `positions`, as a rotary selector switch does. It latches the wire on with the chosen position as its signal, so it never turns the wire off.

- **Pressing a position** goes to it. **Previous and next** step through the positions in order, wrapping by default. While the wire is off, or sending a signal that isn't a position, next goes to the first position and previous to the last. A step reads the wire when it's pressed, not the last render, so two quick presses take two steps.
- **Selection follows focus.** The positions are a switchboard with `current` set to the wire's position, and `onMove` goes to each position the arrow keys land on. That's the [radio group pattern](https://www.w3.org/WAI/ARIA/apg/patterns/radio/), and the [tabs pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/) with automatic activation.
- **ARIA.** `role="radiogroup"` with `radio`s and `aria-checked` by default; `aria="tablist"` gives `tab`s with `aria-selected`, plus `aria-orientation` when given. Previous and next are plain buttons for you to label, rendered outside the group, since a radio group should hold only radios. Without `wrap`, the one at its end gets `aria-disabled`, which also stops its trigger.
- **Its positions' state.** Like a switch with a signal, a position reads as on (`data-g-power`) only while the wire is at it, and sees its own falling edge as the wire powers off.
- **Components.** `<GRotary>` renders the group (a `div`, or its child with `asChild`) and gives its rotary to the `<GPosition signal>`s inside it. Previous and next come from the hook.

### `GDemux`

[`GDemux`](../../src/react/parts/demux.tsx) is a demultiplexer: a box that routes its wire's power to the output matching the signal. It covers QElement's `q-message`, `q-fold` and `q-swapbox`. The box is a receiver of the wire, and each output is like a small receiver of its own, with `data-g-power` and `data-g-edge` for CSS.

- **Outputs.** `<GOutput signal="websites">` is powered while the wire is on with that signal, and a `<GOutput>` without one whenever the wire is on, so a single unkeyed output is a fold. Without `GOutput`s, `children` can be a function from the signal to an output's content, and left out, each output is the signal's text. `fallback` is an output powered while the wire is off.
- **Edges per output.** An output is mounted while it's powered and while it falls after. On a change, the old output falls while the new one rises, at the same moment, so CSS can cross-fade them in one grid cell. The incoming output first spends a frame mounted with its off attributes, with its styles computed, so rising has something to transition from. Each edge settles when the output's own transition ends, through `holdWhileMoving`, and at once when nothing moves. An output that comes back mid-fall rises again from where it is, and one replaced before it rose is dropped.
- **The wire waits for its outputs.** An output's motion also holds the wire's edge, so when the wire powers off, it stays `falling` (and its signal readable) until the outgoing output has faded. Text outputs keep the signal they were made for, so they never change content as they fade.
- **Falling outputs are `inert`,** so they can't be focused or clicked and leave the accessibility tree. With `aria-live` on the box, only the incoming output is announced.
- **Starting states don't animate.** Outputs present when the demux mounts start on, so the prerendered HTML shows them, and hydration matches.
- **Fitting.** `fit="height" | "width" | "both"` sets `--g-fit-height` and `--g-fit-width` on the box to the largest powered output's layout size, `0px` with none. An incoming output counts from its first frame and an outgoing one doesn't, so the box starts moving to the new size as the swap begins. A `ResizeObserver` re-fits when an output's content changes size. The variables appear after hydration, so CSS should fall back: `height: var(--g-fit-height, auto)`.

The library styles none of this. A cross-fading, height-fitting box needs CSS along these lines:

```css
.tagline {
	display: inline-grid;
	height: var(--g-fit-height, auto);
	overflow: clip;
	transition: height 300ms;
}
.tagline > * {
	grid-area: 1 / 1; /* outputs share one cell */
	opacity: 0;
	transition: opacity 300ms;
}
.tagline > [data-g-power='on'] {
	opacity: 1;
}
```

For width, give the outputs `width: max-content` (or a width of their own), since the box's width is what's animating and an output's height depends on its width.

## Configs: `dismiss`, `focusin`, `noscroll`

Configs are `GSwitch` props that add a behavior around the wire, each `true` (everywhere) or a breakpoint scope (only there): `<GSwitch wire="menu" dismiss focusin noscroll="max-md">` is a mobile menu's button. [`configScope`](../../src/react/media.ts) turns a config into the scope it applies in, or `null`, and a scope is checked when the config acts, so nothing re-binds on resize. Each lives in [`src/react/configs/`](../../src/react/configs/).

They find the wire's receivers through the registry. [`useConnections`](../../src/react/hooks.ts) reads what's connected to a wire with `useSyncExternalStore`, over `circuit.connections` and `probeConnections`, so a switch re-renders as receivers connect and leave. Elements connect only once attached, so its server snapshot is empty: `aria-controls` appears right after hydration, never in the HTML. `receiverElements` sorts the receivers into document order.

### `dismiss`

[`useDismiss`](../../src/react/configs/dismiss.ts) turns the wire off the ways a menu or dialog is dismissed. It listens on the switch and on each receiver, in an effect that runs again whenever the wire's connections change.

- **Escape** in the switch or a receiver trips the wire and refocuses the switch. A trip cuts drivers too, so Escape closes a hover menu while the pointer is still over it. The key's default is prevented, which is how nested menus share it: the innermost open one handles it first (events bubble from the inside out), and the ones around it see `defaultPrevented` and leave it.
- **Focus leaving** the switch and every receiver trips the wire without refocusing. It's checked a frame after `focusout`, once focus has landed, so Shift+Tab from the panel's first link back to its button stays inside.
- **A press on the switch** isn't focus leaving. Safari and Firefox don't focus a clicked button, so pressing it sends focus to the body; until the pointer lifts, the check waits, and the click decides.
- **A closed wire does nothing,** and its receivers mark the `focusout` events they see in a `WeakSet`. A submenu closed by app code can hold focus a moment, until its hiding styles blur it; that `focusout` bubbles into the menu around it, which skips it instead of closing too. A closed submenu's switch doesn't mark events, since it sits inside the open panel whose own check must still run.

### `focusin`

[`useFocusIn`](../../src/react/configs/focusin.ts) moves focus into the panel when this switch turns the wire on, not when anything else does (and not for a wire that starts on). The press marks the focus as pending, and a layout effect takes it once React has committed the power, so a receiver that was `inert` while off no longer is.

- **Where.** [`focusFirst`](../../src/react/configs/focusin.ts) tries each focusable element in the first receiver that has one, in document order, skipping negative `tabindex`, so a roving-tabindex group is entered at its tab stop. It calls `focus({ preventScroll: true })` and checks `document.activeElement`, since asking is the surest test of whether an element is hidden, disabled, or inert.
- **A panel still hidden.** A panel that transitions `visibility` in stays `hidden` until the browser has started its transition, a frame or two after the attribute changes, and hidden elements refuse focus. So while the wire is rising (its receivers hold the rising edge as they move), it tries again each frame. It stops once something takes focus, the edge settles, the wire turns off, or the user has moved focus elsewhere.

### `noscroll`

[`createScrollLock`](../../src/react/configs/noscroll.ts) is one lock per board. Each `noscroll` switch claims it for its wire while mounted, with its scope. The page is locked (`overflow: hidden` on `<html>`, putting the page's own inline value back after) while any claimed wire is on, or still falling, and its scope applies.

- **Claims follow the wire, not the part,** so however the wire turns off (Escape, another switch, app code), the lock is released. QElement tracked the part instead, which leaked a lock when a dialog closed some other way.
- **Kept through the falling edge,** so the scrollbar doesn't come back, shifting the page, while the panel is still animating out.
- **It re-evaluates** when a claimed wire changes and when a claimed scope starts or stops applying, so a `max-md` lock lets go as the window widens past the breakpoint.

## Prerendering and hydration

[Prerendering](https://react.dev/reference/react-dom/server/renderToString) runs components on the server (or at build time) to produce HTML; [hydration](https://react.dev/reference/react-dom/client/hydrateRoot) attaches React to that HTML in the browser. Hydration expects the browser's first render to produce exactly the same HTML. If it doesn't, React throws the HTML away and renders from scratch, which flashes and costs time.

The rules this layer follows:

- **Everything the HTML shows comes from the circuit**, which is built during render from the same props on both sides. So the first client render matches.
- **Browser-only facts wait for hydration.** Breakpoints, computed styles, and elements are only touched in effects, ref callbacks, and event handlers, which never run while prerendering. What renders from them (a scoped `inert`, `aria-controls`) is read through `useSyncExternalStore` with a server snapshot that matches the HTML, and arrives in the render right after hydration.

[`prerender.test.tsx`](../../src/react/prerender.test.tsx) renders real trees in Node, with no DOM at all, and checks the HTML. [`hydrate.test.tsx`](../../src/react/hydrate.test.tsx) hydrates that HTML and checks that React kept it unchanged and reported no mismatch. It watches for both ways React 19 reports one: a text mismatch is an error React recovers from by rendering from scratch, but an attribute mismatch (a wrong `data-g-power`, say) is only logged to the console, and the attribute stays wrong.
