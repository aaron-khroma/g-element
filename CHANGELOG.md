# @styleeyes/g-element

## 0.1.2

### Patch Changes

- [#14](https://github.com/aaron-khroma/g-element/pull/14) [`2f5df6f`](https://github.com/aaron-khroma/g-element/commit/2f5df6f01bad662ede0200fb72ea09269eb1d1ba) Thanks [@aaron-khroma](https://github.com/aaron-khroma)! - The overlay is now held open by a wire, `g-overlay`, which its chord toggles. Any switch on it opens the overlay too, such as `<GSwitch wire="/g-overlay">` for visitors without a keyboard, and reads as pressed while the overlay is open. `overlay={{ wire }}` picks another wire.

## 0.1.1

### Patch Changes

- [`6ec49ac`](https://github.com/aaron-khroma/g-element/commit/6ec49acf60edf5d83cf54aed8795f35aaf141207) Thanks [@aaron-khroma](https://github.com/aaron-khroma)! - Keep the Alert demo device's button in place when its message appears.

- [`4542679`](https://github.com/aaron-khroma/g-element/commit/4542679c46847027806debc2828dcdcf72086d23) Thanks [@aaron-khroma](https://github.com/aaron-khroma)! - Redraw the demo devices in the Style Eyes site's strand-type design: one-pixel outlines, indicator lights, and panes of glass. They now take their look from utilities the page defines (`strand`, `mote`, `pane`, and others), listed in `src/demo/index.ts`. The library itself is unchanged.

- [`6dc0dc8`](https://github.com/aaron-khroma/g-element/commit/6dc0dc8b5af9c6bead270fd0f77a44dfe453421f) Thanks [@aaron-khroma](https://github.com/aaron-khroma)! - The overlay is drawn in fine one-pixel lines. Each element's outline is dotted and sits just outside its edges, so it no longer covers them, and lights where a wire meets its elements are filled while it's powered.

## 0.1.0

### Minor Changes

- [#7](https://github.com/aaron-khroma/g-element/pull/7) [`30f5b4a`](https://github.com/aaron-khroma/g-element/commit/30f5b4a73b7a45422ff85f0cb506dbdb36b9db88) Thanks [@aaron-khroma](https://github.com/aaron-khroma)! - Add the `dismiss`, `focusin`, and `noscroll` configs to `GSwitch`, each `true` or a breakpoint scope (`noscroll="max-md"`):

  - `dismiss` turns the wire off on Escape in the switch or its receivers (refocusing the switch), and when focus leaves them all. Nested menus close one at a time. It makes the switch report `aria-expanded`, with `aria-controls` naming its receivers' ids.
  - `focusin` focuses the first tab stop in the wire's first receiver when the switch turns the wire on.
  - `noscroll` locks the page's scrolling while the wire is on, and until it has finished falling. However the wire turns off, the lock is released.

  `aria="expanded"` is available without `dismiss` too. A receiver's `inert` can now be a breakpoint scope (`inert="max-md"`), applied right after hydration.

- [#4](https://github.com/aaron-khroma/g-element/pull/4) [`ba05d83`](https://github.com/aaron-khroma/g-element/commit/ba05d83e5491014a612051058ca280fc3182cad8) Thanks [@aaron-khroma](https://github.com/aaron-khroma)! - Add edges, wire names, breakpoint scopes, triggers, and the connection registry to core. Measurements now carry an `edge` (`off`, `rising`, `on`, `falling`) that settles once a frame has passed and every `holdEdge` hold is let go. `CircuitEnv` gains `requestFrame` and `cancelFrame`. New: `resolveWirePath`, which turns a wire name into the wire path the circuit uses (bundled into its device), `parseScope` for Tailwind-style breakpoint scopes, `parseTrigger` for trigger strings, and `connect` / `connections` / `probeConnections` on every circuit (also `createRegistry`).

- [#10](https://github.com/aaron-khroma/g-element/pull/10) [`83da7eb`](https://github.com/aaron-khroma/g-element/commit/83da7eb5502a962fd5e034cb136433cfb0ab7755) Thanks [@aaron-khroma](https://github.com/aaron-khroma)! - Add `@styleeyes/g-element/demo`: a styled device for each WAI-ARIA pattern GElement builds, plus the tagline, for showcase sites. They're demo code, not part of the API, and can change in any release. See the developer guide's Storybook page for what a site needs to show them.

- [#6](https://github.com/aaron-khroma/g-element/pull/6) [`45ac6ef`](https://github.com/aaron-khroma/g-element/commit/45ac6ef6807d9f1ef96165f1eef361b6e7b50e9f) Thanks [@aaron-khroma](https://github.com/aaron-khroma)! - Add `GDemux` and `GOutput`: a box that routes its wire's power to the output matching the signal. Each output has its own `data-g-power` and `data-g-edge`, so when the signal changes, the old output falls while the new one rises, and CSS can cross-fade them in place. `children` can also be a function of the signal (by default, its text), and `fallback` shows while the wire is off. `fit` sets `--g-fit-height` and `--g-fit-width` on the box from its powered outputs' sizes, for CSS to transition.

- [#6](https://github.com/aaron-khroma/g-element/pull/6) [`234d0f5`](https://github.com/aaron-khroma/g-element/commit/234d0f56fc33834a134b2babc7c84e5cd8946e83) Thanks [@aaron-khroma](https://github.com/aaron-khroma)! - Add `GHold` and `useGHold`: an element that keeps its wire on while it's hovered or has focus inside it, then lets go after a `releaseDelay` (300 ms by default). It never turns a wire on, so a menu's panel can keep the menu open once its button has opened it. `GSwitch` takes a `releaseDelay` too, so the pointer can cross from a hover switch to its panel.

  Parts nested with `asChild` now share their element: the outer part's ref is merged with the inner part's own, instead of being replaced by it.

- [#9](https://github.com/aaron-khroma/g-element/pull/9) [`f289b1f`](https://github.com/aaron-khroma/g-element/commit/f289b1f8d715126ee800af12cb1e120376ca3b7f) Thanks [@aaron-khroma](https://github.com/aaron-khroma)! - Add the overlay: press Alt+Shift+G on any page to draw the circuit over it, with each wire as a line through its elements, glowing while powered, labeled with its wire path and signal. It's on by default and loads on the first press, as a separate chunk. `<GCircuit overlay={false}>` turns it off, `overlay={{ chord }}` picks another chord, and `--g-overlay-color` sets its color. Also adds `circuit.wirePaths()`, and `react-dom` as an optional peer dependency.

- [#6](https://github.com/aaron-khroma/g-element/pull/6) [`1da90d1`](https://github.com/aaron-khroma/g-element/commit/1da90d1eee66e0e0d137f541152d5fb7f4cb5a0a) Thanks [@aaron-khroma](https://github.com/aaron-khroma)! - Treat power and signal as one power signal: a wire carries a signal only while it's powered. `power(wire, true, { signal })` and `toggle(wire, { signal })` latch a wire with a signal, and `setSignal` is removed. Toggling with a signal takes over a wire that's sending another one, and trips only a wire already sending it. When power falls, the signal stays readable through the `falling` edge, then reads `null`. A starting `signal` in a schematic now needs `powered: true`.

- [#5](https://github.com/aaron-khroma/g-element/pull/5) [`1d27f27`](https://github.com/aaron-khroma/g-element/commit/1d27f27340ec3756208d6a77f0d12fa1000d1860) Thanks [@aaron-khroma](https://github.com/aaron-khroma)! - Add the React layer's foundation. `<GCircuit>` provides a circuit built from its `wires`, `buses`, and `breakpoints`; `<GDevice>` bundles the wires named inside it under its own name and installs its own schematic. `usePower`, `useSignal`, `useEdge`, `useWire`, and `useCircuit` read and change wires. `useReceiver` and `<GReceiver>` connect elements to wires with `data-g-power`, `data-g-edge`, `data-g-signal`, and optional `inert`, and hold each edge while the element's CSS transitions run. `Slot` gives a component's props to its child (`asChild`). Everything prerenders with the right starting states and hydrates without mismatches.

- [#6](https://github.com/aaron-khroma/g-element/pull/6) [`0d8a453`](https://github.com/aaron-khroma/g-element/commit/0d8a4539d790b093e2e9d0827a4b149cb3135554) Thanks [@aaron-khroma](https://github.com/aaron-khroma)! - Add `GRotary`, `GPosition`, and `useGRotary`: a rotary switch that powers its wire with one of its `positions` as the signal. Pressing a position goes to it, previous and next inputs step through the positions, and the arrow keys move between them, going to each one as it's focused. It's a radio group by default, or a tab list with `aria="tablist"`.

  Add `useGSwitchboard`, the keyboard focus of a group of inputs: one tab stop, with arrow keys, Home, and End moving focus between its items.

- [#10](https://github.com/aaron-khroma/g-element/pull/10) [`c31fa1a`](https://github.com/aaron-khroma/g-element/commit/c31fa1acdf0c000025665e5d884bedbc0fe0b840) Thanks [@aaron-khroma](https://github.com/aaron-khroma)! - Add `aria="none"` to `GSwitch`, for an input whose own state shouldn't be announced: a link that previews something while it's hovered or focused (`aria-pressed` isn't allowed on links), or a tooltip's trigger.

- [#6](https://github.com/aaron-khroma/g-element/pull/6) [`93e9305`](https://github.com/aaron-khroma/g-element/commit/93e9305375b2e73d7ec9964b9439277438c725eb) Thanks [@aaron-khroma](https://github.com/aaron-khroma)! - Add `GSwitch` and `useGSwitch`, the first part. A click toggles its wire, or an `off|on` trigger pair such as `mouseleave|mouseenter` powers it only while held. It reports its state with `aria-pressed`, or `role="switch"` and `aria-checked` with `aria="switch"`, and projects `data-g-power` and `data-g-edge` onto itself. It renders a `button` by default, another element with `as` (made focusable and pressable with Enter and Space), or its child with `asChild`.

- [#6](https://github.com/aaron-khroma/g-element/pull/6) [`a21dbd7`](https://github.com/aaron-khroma/g-element/commit/a21dbd78c8f26ddde76355494fa982f6406f0d61) Thanks [@aaron-khroma](https://github.com/aaron-khroma)! - `GSwitch` and `useGSwitch` take a `signal`, sent with the switch's power whether it latches or is held. Switches with different signals on one wire act as tabs, and each reads as pressed (`aria-pressed`, `data-g-power`) only while the wire sends its signal. `asChild` now leaves a link with an `href` as it is, instead of giving it a button's role.

- [#8](https://github.com/aaron-khroma/g-element/pull/8) [`48fd8fd`](https://github.com/aaron-khroma/g-element/commit/48fd8fdd27d96c9910d8fd5374000a226c832027) Thanks [@aaron-khroma](https://github.com/aaron-khroma)! - Add the Tailwind CSS 4 plugin, `@plugin '@styleeyes/g-element/tailwind';`, with variants for the attributes receivers render: `g-on:`, `g-off:`, `g-rising:`, `g-falling:`, and `g-signal-[…]:` (`_` for a space). They match the element itself and combine with Tailwind's `group-*`, `peer-*`, `in-*`, `has-*`, and `not-*`. Edge variants win over power variants for the same property. `tailwindcss` is an optional peer dependency.

- [#3](https://github.com/aaron-khroma/g-element/pull/3) [`0c939d0`](https://github.com/aaron-khroma/g-element/commit/0c939d0e56214cc6a03683c3b3df8195c9265bb8) Thanks [@aaron-khroma](https://github.com/aaron-khroma)! - Rework the circuit store around latches and momentary drivers, with circuit vocabulary throughout. Wires resolve power and signal from a latch (`power`, `toggle`, `setSignal`) and from drivers (`drive`, `release` with an optional delay, sustain-only holds). `measure(wire)` returns a frozen `Measurement`, and `probe` / `probeAll` watch for changes. `trip` cuts a wire like a breaker. Schematics (`install`) declare starting states and buses with pullups, reference-counted. `everPowered` and injectable timers are new. `read`, `subscribe`, and `drive(wire, partial)` are replaced.
