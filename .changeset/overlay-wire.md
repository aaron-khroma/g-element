---
'@styleeyes/g-element': patch
---

The overlay is now held open by a wire, `g-overlay`, which its chord toggles. Any switch on it opens the overlay too, such as `<GSwitch wire="/g-overlay">` for visitors without a keyboard, and reads as pressed while the overlay is open. `overlay={{ wire }}` picks another wire.
