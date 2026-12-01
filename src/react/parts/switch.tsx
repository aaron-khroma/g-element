import { useState, type HTMLAttributes, type ReactNode, type Ref } from 'react';
import type { Edge, Measurement } from '../../core/index.js';
import { useBoard } from '../context.js';
import { useWire, useWirePath } from '../hooks.js';
import { useTrigger } from '../listeners.js';
import { useMergedRef } from '../slot.js';
import { InputElement, useInputRef } from './input.js';
import type { Pressable } from './press.js';

export interface SwitchOptions {
	/**
	 * The events that work the switch (see `parseTrigger`). A single event toggles the wire; an
	 * `off|on` pair powers it only while held. Defaults to `'click'`.
	 */
	readonly trigger?: string;
	/**
	 * The signal this switch sends with its power. Switches with different signals on one wire act
	 * as tabs: pressing one takes the wire over, and each reads as pressed only while the wire sends
	 * its signal.
	 */
	readonly signal?: string;
	/**
	 * How long a held switch keeps its wire on after it's let go, in milliseconds. Holding it again
	 * in that time cancels the release. With a `GHold`, this lets the pointer cross from a hover
	 * switch to its panel. Defaults to 0.
	 */
	readonly releaseDelay?: number;
	/** How assistive technology hears the state: a pressed button (default) or an on/off switch. */
	readonly aria?: 'pressed' | 'switch';
	/** A name for the overlay. Defaults to the element's `id`, else its tag name. */
	readonly label?: string;
}

/**
 * Props for the switch's input element. Spread them onto it: `<button {...inputProps}>`. They show
 * the switch's own state, which for a switch with a signal is the wire's state only while the wire
 * sends that signal.
 */
export interface SwitchInputProps {
	readonly ref: (element: Element | null) => (() => void) | undefined;
	readonly 'aria-pressed'?: boolean;
	readonly role?: 'switch';
	readonly 'aria-checked'?: boolean;
	readonly 'data-g-power': 'on' | 'off';
	readonly 'data-g-edge': Edge;
}

export interface Switch {
	readonly inputProps: SwitchInputProps;
	/** The wire's measurement, for rendering from it. */
	readonly state: Measurement;
}

/**
 * Make an element the input of a switch on a wire. By default a click toggles the wire's power;
 * a trigger pair such as `'mouseleave|mouseenter'` powers it only while held. Either way, the
 * switch's `signal`, if it has one, goes with the power.
 */
export function useGSwitch(wireName: string, options: SwitchOptions = {}): Switch {
	const { trigger = 'click', signal, releaseDelay = 0, aria = 'pressed', label } = options;
	const { circuit } = useBoard();
	const wirePath = useWirePath(wireName);
	const state = useWire(wireName);

	// This switch's own driver, stable for its lifetime: two switches holding one wire are two
	// drivers, so one letting go leaves the other's hold in place.
	const [driver] = useState(() => Symbol(label ?? signal ?? 'switch'));

	// What the switch sends with its power. Left out, not `undefined`, when it has no signal.
	const sent = signal === undefined ? {} : { signal };

	const listen = useTrigger(trigger, {
		latch: () => circuit.toggle(wirePath, sent),
		pulse: (on) => {
			if (on) circuit.drive(wirePath, driver, sent);
			else circuit.release(wirePath, driver, { delay: releaseDelay });
		},
	});
	const ref = useInputRef(wirePath, listen, driver, label);

	// Whether the wire's state is this switch's. The signal is held while the wire falls, so a
	// switch whose signal is going out still sees its own falling edge.
	const sending = signal === undefined || state.signal === signal;
	const pressed = state.powered && sending;

	const inputProps: SwitchInputProps = {
		ref,
		// One ARIA vocabulary or the other, with the other's attributes absent, not `undefined`.
		...(aria === 'switch'
			? { role: 'switch', 'aria-checked': pressed }
			: { 'aria-pressed': pressed }),
		'data-g-power': pressed ? 'on' : 'off',
		'data-g-edge': sending ? state.edge : 'off',
	};
	return { inputProps, state };
}

export interface GSwitchProps
	extends
		Omit<HTMLAttributes<HTMLElement>, 'role' | 'aria-pressed' | 'aria-checked'>,
		SwitchOptions {
	readonly wire: string;
	/** The element to render. Defaults to `button`; anything else is made keyboard-pressable. */
	readonly as?: Pressable;
	/** Give the switch's props to the single child element, instead of rendering one. */
	readonly asChild?: boolean;
	readonly ref?: Ref<Element>;
}

/** A switch as a component: a `button` by default, another element with `as`, or its child. */
export function GSwitch({
	wire,
	trigger,
	signal,
	releaseDelay,
	aria,
	label,
	as,
	asChild,
	children,
	ref,
	...props
}: GSwitchProps): ReactNode {
	const { inputProps } = useGSwitch(wire, {
		...(trigger !== undefined && { trigger }),
		...(signal !== undefined && { signal }),
		...(releaseDelay !== undefined && { releaseDelay }),
		...(aria !== undefined && { aria }),
		...(label !== undefined && { label }),
	});
	const merged = useMergedRef(ref, inputProps.ref);
	return (
		<InputElement as={as} asChild={asChild} {...props} {...inputProps} ref={merged}>
			{children}
		</InputElement>
	);
}
