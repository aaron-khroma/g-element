---
'@styleeyes/g-element': minor
---

`GSwitch` and `useGSwitch` take a `signal`, sent with the switch's power whether it latches or is held. Switches with different signals on one wire act as tabs, and each reads as pressed (`aria-pressed`, `data-g-power`) only while the wire sends its signal. `asChild` now leaves a link with an `href` as it is, instead of giving it a button's role.
