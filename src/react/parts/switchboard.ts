import { useState, type KeyboardEvent } from 'react';

/** Which arrow keys move focus in a group: Left and Right, or Up and Down. */
export type Orientation = 'horizontal' | 'vertical';

export interface SwitchboardOptions {
	/** Which arrow keys move focus. Left out, both pairs do (a radio group's keys). */
	readonly orientation?: Orientation | undefined;
	/** Whether moving past the last item comes back to the first, and the reverse. Defaults to `true`. */
	readonly wrap?: boolean | undefined;
	/**
	 * The index of the item holding the group's tab stop, for a group whose selection decides it (a
	 * rotary's position). Left out, it's the item focused last, starting with the first.
	 */
	readonly current?: number | undefined;
	/** Called after the keyboard moves focus to an item, with the item's index. */
	readonly onMove?: ((index: number) => void) | undefined;
}

export interface SwitchboardGroupProps {
	readonly 'data-g-switchboard': '';
	readonly onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
}

export interface SwitchboardItemProps {
	readonly 'data-g-item': '';
	readonly tabIndex: 0 | -1;
	readonly onFocus: () => void;
}

export interface Switchboard {
	/** Props for the group element, around every item. */
	readonly groupProps: SwitchboardGroupProps;
	/** Props for the item at `index`. Items are indexed in the order they're rendered. */
	readonly itemProps: (index: number) => SwitchboardItemProps;
}

type Move = 'next' | 'previous' | 'first' | 'last';

/**
 * Keyboard focus for a group of inputs, such as a toolbar, a radio group, or a tab list. The group
 * is a single tab stop: Tab enters it at one item and leaves it at the next, and the arrow keys move
 * focus between its items (a roving tabindex). Home and End go to the first and last item, and
 * disabled items are passed over. Holds no wire: parts build on it.
 */
export function useGSwitchboard(options: SwitchboardOptions = {}): Switchboard {
	const { orientation, wrap = true, current, onMove } = options;

	const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
		// A key held with a modifier is a shortcut, and a group nested inside this one has already
		// moved its own focus.
		if (event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;

		const group = event.currentTarget;
		const rtl = group.closest('[dir]')?.getAttribute('dir') === 'rtl';
		const move = moveFor(event.key, orientation, rtl);
		if (move === null) return;

		// Keys pressed in something that isn't an item (a field inside the group) are its own.
		const items = itemsOf(group);
		const { target } = event;
		const from = items.findIndex((item) => target instanceof Node && item.contains(target));
		if (from < 0) return;

		// The arrow keys would otherwise scroll the page, even at the end of a group that doesn't wrap.
		event.preventDefault();

		const to = landing(items, from, move, wrap);
		const item = items[to];
		if (!(item instanceof HTMLElement)) return;
		item.focus();
		onMove?.(to);
	};

	// The item focused last. Its `onFocus` catches every way in: Tab, a click, an arrow key.
	const [focused, setFocused] = useState(0);

	// `??`, not `||`: a current item of 0 is still the owner's choice.
	const stop = current ?? focused;

	// Items out of the tab order still take focus from `focus()`, which is how the arrow keys
	// reach them.
	const itemProps = (index: number): SwitchboardItemProps => ({
		'data-g-item': '',
		tabIndex: index === stop ? 0 : -1,
		onFocus: () => setFocused(index),
	});

	return { groupProps: { 'data-g-switchboard': '', onKeyDown }, itemProps };
}

/** What a key does in a group, or `null` for a key it leaves alone. */
function moveFor(key: string, orientation: Orientation | undefined, rtl: boolean): Move | null {
	switch (key) {
		case 'Home':
			return 'first';
		case 'End':
			return 'last';
		case 'ArrowDown':
			return orientation === 'horizontal' ? null : 'next';
		case 'ArrowUp':
			return orientation === 'horizontal' ? null : 'previous';
		// Right-to-left text reads from the right, so Left moves forward.
		case 'ArrowRight':
			return orientation === 'vertical' ? null : rtl ? 'previous' : 'next';
		case 'ArrowLeft':
			return orientation === 'vertical' ? null : rtl ? 'next' : 'previous';
		default:
			return null;
	}
}

/** A group's items in document order, leaving out the items of a group nested inside it. */
function itemsOf(group: Element): Element[] {
	return [...group.querySelectorAll('[data-g-item]')].filter(
		(item) => item.closest('[data-g-switchboard]') === group,
	);
}

function enabled(item: Element): boolean {
	return !item.matches(':disabled') && item.getAttribute('aria-disabled') !== 'true';
}

/**
 * The index a move lands on, passing over disabled items, or -1 when there's nowhere to go. Next
 * and previous wrap around only if the group wraps.
 */
function landing(items: readonly Element[], from: number, move: Move, wrap: boolean): number {
	const forward = move === 'next' || move === 'first';
	const by = forward ? 1 : -1;

	// First and last start at an end; next and previous start beside the focused item.
	let index = move === 'first' ? 0 : move === 'last' ? items.length - 1 : from + by;

	// Each item is looked at once at most, so a group that's all disabled ends the loop.
	for (let looked = 0; looked < items.length; looked++) {
		// Only next and previous can run off an end: first and last start at one and run out of
		// looks before reaching the other.
		if (index < 0 || index >= items.length) {
			if (!wrap) return -1;
			index = forward ? 0 : items.length - 1;
		}

		const item = items[index];
		if (item && enabled(item)) return index;

		index += by;
	}

	// Every item is disabled.
	return -1;
}
