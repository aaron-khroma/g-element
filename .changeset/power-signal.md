---
'@styleeyes/g-element': minor
---

Treat power and signal as one power signal: a wire carries a signal only while it's powered. `power(wire, true, { signal })` and `toggle(wire, { signal })` latch a wire with a signal, and `setSignal` is removed. Toggling with a signal takes over a wire that's sending another one, and trips only a wire already sending it. When power falls, the signal stays readable through the `falling` edge, then reads `null`. A starting `signal` in a schematic now needs `powered: true`.
