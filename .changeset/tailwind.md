---
'@styleeyes/g-element': minor
---

Add the Tailwind CSS 4 plugin, `@plugin '@styleeyes/g-element/tailwind';`, with variants for the attributes receivers render: `g-on:`, `g-off:`, `g-rising:`, `g-falling:`, and `g-signal-[…]:` (`_` for a space). They match the element itself and combine with Tailwind's `group-*`, `peer-*`, `in-*`, `has-*`, and `not-*`. Edge variants win over power variants for the same property. `tailwindcss` is an optional peer dependency.
