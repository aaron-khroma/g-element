/** Classes the devices share. Each shows its wire's state through GElement's `g-*` variants. */

const focus = 'outline-brand focus-visible:outline-2 focus-visible:outline-offset-2 cursor-pointer';

/** A pill button that fills with the brand color while it's on. */
export const pill = `${focus} border-edge g-on:border-brand g-on:bg-brand g-on:text-brand-950 rounded-full border px-3 py-1 transition-colors duration-200 motion-reduce:transition-none`;

/** A button across the top of something it expands, with a chevron that turns while it's on. */
export const bar = `${focus} group flex w-full items-center justify-between gap-2 py-1.5 text-start font-bold`;

/**
 * A `GDemux fit="height"` box that opens and closes around its outputs. They share one cell, and each
 * fades as its own power changes.
 */
export const fold =
	'grid h-(--g-fit-height,auto) overflow-clip transition-[height] duration-300 *:[grid-area:1/1] *:h-fit *:opacity-0 *:transition-opacity *:duration-300 *:g-on:opacity-100 motion-reduce:transition-none motion-reduce:*:transition-none';
