---
'@styleeyes/g-element': minor
---

Add `GHold` and `useGHold`: an element that keeps its wire on while it's hovered or has focus inside it, then lets go after a `releaseDelay` (300 ms by default). It never turns a wire on, so a menu's panel can keep the menu open once its button has opened it. `GSwitch` takes a `releaseDelay` too, so the pointer can cross from a hover switch to its panel.

Parts nested with `asChild` now share their element: the outer part's ref is merged with the inner part's own, instead of being replaced by it.
