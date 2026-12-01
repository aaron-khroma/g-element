---
'@styleeyes/g-element': minor
---

Add `GDemux` and `GOutput`: a box that routes its wire's power to the output matching the signal. Each output has its own `data-g-power` and `data-g-edge`, so when the signal changes, the old output falls while the new one rises, and CSS can cross-fade them in place. `children` can also be a function of the signal (by default, its text), and `fallback` shows while the wire is off. `fit` sets `--g-fit-height` and `--g-fit-width` on the box from its powered outputs' sizes, for CSS to transition.
