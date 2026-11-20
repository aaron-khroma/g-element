---
'@styleeyes/g-element': minor
---

Add `GSwitch` and `useGSwitch`, the first part. A click toggles its wire, or an `off|on` trigger pair such as `mouseleave|mouseenter` powers it only while held. It reports its state with `aria-pressed`, or `role="switch"` and `aria-checked` with `aria="switch"`, and projects `data-g-power` and `data-g-edge` onto itself. It renders a `button` by default, another element with `as` (made focusable and pressable with Enter and Space), or its child with `asChild`.
