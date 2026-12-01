import { createContext, use, useState, type HTMLAttributes, type ReactNode, type Ref } from 'react';
import type { Edge, Measurement } from '../../core/index.js';
import { useBoard } from '../context.js';
import { useWire, useWirePath } from '../hooks.js';
import { useTrigger } from '../listeners.js';
import { Slot, useMergedRef } from '../slot.js';
import { InputElement, useInputRef, useInputRefs } from './input.js';
import type { Pressable } from './press.js';
import {
	useGSwitchboard,
	type Orientation,
	type SwitchboardGroupProps,
	type SwitchboardItemProps,
} from './switchboard.js';

type RefCallback = (element: Element | null) => (() => void) | undefined;

export interface RotaryOptions {
	/** The signals the rotary steps through, in order. */
	readonly positions: readonly string[];
	/** Whether stepping past the last position comes back to the first. Defaults to `true`. */
	readonly wrap?: boolean;
	/** Which arrow keys move between positions. Left out, both pairs do. */
	readonly orientation?: Orientation;
	/** How assistive technology hears the positions: a radio group (default) or a tab list. */
	readonly aria?: 'radiogroup' | 'tablist';
}

export interface RotaryGroupProps extends SwitchboardGroupProps {
	readonly role: 'radiogroup' | 'tablist';
	readonly 'aria-orientation'?: Orientation;
}

/** Props for one position's input. Like a switch's, they show whether the wire is at it. */
export interface RotaryPositionProps extends SwitchboardItemProps {
	readonly ref: RefCallback;
	readonly role: 'radio' | 'tab';
	readonly 'aria-checked'?: boolean;
	readonly 'aria-selected'?: boolean;
	readonly 'data-g-power': 'on' | 'off';
	readonly 'data-g-edge': Edge;
}

/** Props for a previous or next input. It's disabled at the end it can't step past. */
export interface RotaryStepProps {
	readonly ref: RefCallback;
	readonly 'aria-disabled'?: true;
}

export interface Rotary {
	/** Props for the element around the positions. */
	readonly groupProps: RotaryGroupProps;
	/** Props for a position's input. Render the positions in order, inside the group. */
	readonly positionProps: (position: string) => RotaryPositionProps;
	/** Props for an input that steps back. Render it outside the group. */
	readonly previousProps: RotaryStepProps;
	/** Props for an input that steps forward. Render it outside the group. */
	readonly nextProps: RotaryStepProps;
	/** The position the wire is at, or `null` while it's off or sending a signal that isn't one. */
	readonly position: string | null;
	/** The wire's measurement, for rendering from it. */
	readonly state: Measurement;
}

/**
 * Make a set of inputs a rotary switch on a wire: it powers the wire with one of its `positions` as
 * the signal. Pressing a position goes to it, previous and next step through them in order, and
 * the arrow keys move between positions, going to each one as it's focused.
 */
export function useGRotary(wireName: string, options: RotaryOptions): Rotary {
	const { positions, wrap = true, orientation, aria = 'radiogroup' } = options;
	const { circuit } = useBoard();
	const wirePath = useWirePath(wireName);
	const state = useWire(wireName);

	const { powered, signal } = state;
	const position = powered && signal !== null && positions.includes(signal) ? signal : null;
	const index = position === null ? -1 : positions.indexOf(position);

	// A rotary latches the wire on at a position, which takes it over from any other signal.
	const goTo = (to: string) => circuit.power(wirePath, true, { signal: to });

	// Read from the wire when pressed, not from this render, so two quick presses take two steps.
	const step = (by: 1 | -1) => {
		const now = circuit.measure(wirePath);
		const from = now.powered && now.signal !== null ? positions.indexOf(now.signal) : -1;

		// From no position, next goes to the first and previous to the last.
		const to = from < 0 ? (by > 0 ? 0 : positions.length - 1) : from + by;
		const wrapped = (to + positions.length) % positions.length;
		if (wrapped !== to && !wrap) return;

		const next = positions[wrapped];
		if (next !== undefined) goTo(next);
	};

	// Selection follows focus: the position the arrow keys land on is the one the wire goes to.
	const switchboard = useGSwitchboard({
		orientation,
		wrap,
		current: index < 0 ? undefined : index,
		onMove: (to) => {
			const next = positions[to];
			if (next !== undefined) goTo(next);
		},
	});

	const positionRefs = useInputRefs(wirePath, positions, goTo);

	// The step inputs never drive the wire, but a part's inputs share one ref callback that takes a
	// driver to release.
	const [driver] = useState(() => Symbol('rotary'));
	const previousRef = useInputRef(
		wirePath,
		useTrigger('click', { latch: () => step(-1) }),
		driver,
		'previous',
	);
	const nextRef = useInputRef(
		wirePath,
		useTrigger('click', { latch: () => step(1) }),
		driver,
		'next',
	);

	const tabs = aria === 'tablist';

	return {
		groupProps: {
			...switchboard.groupProps,
			role: aria,
			// Radio groups have no orientation in ARIA; tab lists do.
			...(tabs && orientation !== undefined && { 'aria-orientation': orientation }),
		},
		positionProps: (at) => {
			const i = positions.indexOf(at);
			const ref = positionRefs.get(at);
			if (i < 0 || !ref) throw new Error(`"${at}" isn't one of the rotary's positions.`);

			// The signal is held while the wire falls, so the position going out sees its falling edge.
			const sending = signal === at;
			const checked = powered && sending;
			return {
				...switchboard.itemProps(i),
				ref,
				role: tabs ? 'tab' : 'radio',
				...(tabs ? { 'aria-selected': checked } : { 'aria-checked': checked }),
				'data-g-power': checked ? 'on' : 'off',
				'data-g-edge': sending ? state.edge : 'off',
			};
		},
		previousProps: {
			ref: previousRef,
			...(!wrap && index === 0 && { 'aria-disabled': true }),
		},
		nextProps: {
			ref: nextRef,
			...(!wrap && index === positions.length - 1 && { 'aria-disabled': true }),
		},
		position,
		state,
	};
}

const RotaryContext = createContext<Rotary | null>(null);

export interface GRotaryProps
	extends Omit<HTMLAttributes<HTMLElement>, 'role' | 'onKeyDown'>, RotaryOptions {
	readonly wire: string;
	/** Give the group's props to the single child element, instead of rendering a `div`. */
	readonly asChild?: boolean;
}

/**
 * A rotary's positions as a component: a group (a `div`, or its child with `asChild`) around
 * `<GPosition>`s. For previous and next inputs, which sit outside the group, use `useGRotary`.
 */
export function GRotary({
	wire,
	positions,
	wrap,
	orientation,
	aria,
	asChild,
	children,
	...props
}: GRotaryProps): ReactNode {
	const rotary = useGRotary(wire, {
		positions,
		...(wrap !== undefined && { wrap }),
		...(orientation !== undefined && { orientation }),
		...(aria !== undefined && { aria }),
	});
	const Group = asChild ? Slot : 'div';
	return (
		<RotaryContext value={rotary}>
			<Group {...props} {...rotary.groupProps}>
				{children}
			</Group>
		</RotaryContext>
	);
}

export interface GPositionProps extends Omit<
	HTMLAttributes<HTMLElement>,
	'role' | 'aria-checked' | 'aria-selected' | 'tabIndex' | 'onFocus'
> {
	/** The position this input goes to, one of the rotary's `positions`. */
	readonly signal: string;
	/** The element to render. Defaults to `button`; anything else is made keyboard-pressable. */
	readonly as?: Pressable;
	/** Give the position's props to the single child element, instead of rendering one. */
	readonly asChild?: boolean;
	readonly ref?: Ref<Element>;
}

/** One position of the `<GRotary>` around it. */
export function GPosition({
	signal,
	as,
	asChild,
	children,
	ref,
	...props
}: GPositionProps): ReactNode {
	const rotary = use(RotaryContext);
	if (!rotary) throw new Error('<GPosition> needs a <GRotary> around it.');
	const positionProps = rotary.positionProps(signal);
	const merged = useMergedRef(ref, positionProps.ref);
	return (
		<InputElement as={as} asChild={asChild} {...props} {...positionProps} ref={merged}>
			{children}
		</InputElement>
	);
}
