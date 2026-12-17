/**
 * Demo devices: one labeled box for each WAI-ARIA pattern GElement builds, plus the tagline, in the
 * Style Eyes look. They're showcase code for GElement's own Storybook and the Style Eyes site, not part
 * of the library's API, and they can change in any release.
 *
 * Each device fills the box it's put in, and its wires are bundled under its own name, so devices never
 * affect each other. Where they sit is up to the page. They need, from the page:
 *
 * - A `<GCircuit>` around them, and Tailwind CSS 4 with GElement's plugin.
 * - A Tailwind `@source` that includes this folder, since Tailwind doesn't scan `node_modules`.
 * - The strand-type design's utilities: `strand`, `wire`, `mote` (and their `-on` states), `unlit`,
 *   `lit`, `divider`, `strand-focus`, `icon`, `pane`, the `type-*` text styles, and `power-alert`,
 *   `power-admin`, and `power-debug`. The Storybook's `stories/strand.css` has a copy of them.
 * - These theme colors: `upon` and `upon-muted`; `neutral-950`; and the steps `200` and `400` of
 *   `sapphire`, `spinel`, and `amber`.
 */
export { AccordionDevice } from './AccordionDevice.js';
export { AlertDevice } from './AlertDevice.js';
export { CarouselDevice } from './CarouselDevice.js';
export { DisclosureDevice } from './DisclosureDevice.js';
export { MenuDevice } from './MenuDevice.js';
export { RadioDevice } from './RadioDevice.js';
export { SwitchDevice } from './SwitchDevice.js';
export { TabsDevice } from './TabsDevice.js';
export { TaglineDevice } from './TaglineDevice.js';
export type { Verb } from './TaglineDevice.js';
export { ToggleDevice } from './ToggleDevice.js';
export { ToolbarDevice } from './ToolbarDevice.js';
export { TooltipDevice } from './TooltipDevice.js';
