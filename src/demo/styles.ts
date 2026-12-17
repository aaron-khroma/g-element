/**
 * Classes the devices share. They're drawn in the Style Eyes site's strand-type design, whose utilities
 * (`strand`, `mote`, `lit`, …) come from the page. Each shows its wire's state through GElement's
 * `g-*` variants.
 */

/** A button outlined with a strand, which lights up while it's on. Pair it with `Mote` or an icon. */
export const button =
	'group strand strand-focus unlit type-label g-on:strand-on g-on:lit flex cursor-pointer items-center gap-2 px-3 py-1';

/** The light in a `button`: it's filled while the button is on. */
export const light = 'mote group-g-on:mote-on';

/** A button across the top of something it expands, with a chevron that turns while it's on. */
export const bar =
	'group strand-focus unlit g-on:lit type-heading flex w-full cursor-pointer items-center justify-between gap-2 py-1.5 text-start transition-colors duration-200 motion-reduce:transition-none';

/**
 * A `GDemux fit="height"` box that opens and closes around its outputs. They share one cell, and each
 * fades as its own power changes.
 */
export const fold =
	'grid h-(--g-fit-height,auto) overflow-clip transition-[height] duration-300 *:[grid-area:1/1] *:h-fit *:opacity-0 *:transition-opacity *:duration-300 *:g-on:opacity-100 motion-reduce:transition-none motion-reduce:*:transition-none';
