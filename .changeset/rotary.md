---
'@styleeyes/g-element': minor
---

Add `GRotary`, `GPosition`, and `useGRotary`: a rotary switch that powers its wire with one of its `positions` as the signal. Pressing a position goes to it, previous and next inputs step through the positions, and the arrow keys move between them, going to each one as it's focused. It's a radio group by default, or a tab list with `aria="tablist"`.

Add `useGSwitchboard`, the keyboard focus of a group of inputs: one tab stop, with arrow keys, Home, and End moving focus between its items.
