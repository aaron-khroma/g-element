/**
 * The Tailwind CSS 4 plugin: variants that style an element by the wire state it shows in its
 * `data-g-*` attributes.
 *
 * ```css
 * @import 'tailwindcss';
 * @plugin '@styleeyes/g-element/tailwind';
 * ```
 *
 * Only types come from `tailwindcss`, so the built file imports nothing and works with whichever
 * Tailwind 4 the app has installed.
 */
import type { PluginAPI, PluginWithConfig } from 'tailwindcss/plugin';

/**
 * Quote a value for an attribute selector. A backslash or a double quote would end the string
 * early, so each is escaped with a backslash.
 */
function quoteAttribute(value: string): string {
	const escaped = value.replace(/["\\]/g, '\\$&');
	return `"${escaped}"`;
}

/** A selector matching the element itself when one of its `data-g-*` attributes has a value. */
function matching(attribute: 'power' | 'edge' | 'signal', value: string): string {
	// `&` is the element the utility is on.
	return `&[data-g-${attribute}=${quoteAttribute(value)}]`;
}

function variants({ addVariant, matchVariant }: PluginAPI): void {
	// Power first. A rising element is already on, and a falling one already off.
	addVariant('g-on', matching('power', 'on'));
	addVariant('g-off', matching('power', 'off'));

	// Edges after, so their rules come later in the CSS. While an element rises, a `g-rising:`
	// utility then beats a `g-on:` one for the same property: `g-on:duration-150
	// g-rising:duration-300` is slower on the way in.
	addVariant('g-rising', matching('edge', 'rising'));
	addVariant('g-falling', matching('edge', 'falling'));

	// Any signal, as an arbitrary value: `g-signal-[web_apps]:`, where `_` stands for a space.
	matchVariant('g-signal', (signal) => matching('signal', signal));
}

/**
 * Registers `g-on:`, `g-off:`, `g-rising:`, `g-falling:`, and `g-signal-[…]:`. Each matches the
 * element itself; Tailwind's `group-*`, `peer-*`, `in-*`, `has-*`, and `not-*` reach the
 * elements around it.
 */
const plugin: PluginWithConfig = { handler: variants };

export default plugin;
