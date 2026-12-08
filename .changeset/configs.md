---
'@styleeyes/g-element': minor
---

Add the `dismiss`, `focusin`, and `noscroll` configs to `GSwitch`, each `true` or a breakpoint scope (`noscroll="max-md"`):

- `dismiss` turns the wire off on Escape in the switch or its receivers (refocusing the switch), and when focus leaves them all. Nested menus close one at a time. It makes the switch report `aria-expanded`, with `aria-controls` naming its receivers' ids.
- `focusin` focuses the first tab stop in the wire's first receiver when the switch turns the wire on.
- `noscroll` locks the page's scrolling while the wire is on, and until it has finished falling. However the wire turns off, the lock is released.

`aria="expanded"` is available without `dismiss` too. A receiver's `inert` can now be a breakpoint scope (`inert="max-md"`), applied right after hydration.
