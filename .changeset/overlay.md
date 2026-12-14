---
'@styleeyes/g-element': minor
---

Add the overlay: press Alt+Shift+G on any page to draw the circuit over it, with each wire as a line through its elements, glowing while powered, labeled with its wire path and signal. It's on by default and loads on the first press, as a separate chunk. `<GCircuit overlay={false}>` turns it off, `overlay={{ chord }}` picks another chord, and `--g-overlay-color` sets its color. Also adds `circuit.wirePaths()`, and `react-dom` as an optional peer dependency.
