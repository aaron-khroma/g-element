import { isValidElement, useCallback, useState, type HTMLAttributes, type ReactNode } from 'react';
import type { Edge, Measurement } from '../../core/index.js';
import { useBoard } from '../context.js';
import { useWire, useWirePath } from '../hooks.js';
import { useTrigger } from '../listeners.js';
import { Slot } from '../slot.js';
import { activateWithKeys, pressableProps, type Pressable } from './press.js';

export interface SwitchOptions {
	/**
	 * The events that work the switch (see `parseTrigger`). A single event toggles the wire; an
	 * `off|on` pair powers it only while held. Defaults to `'click'`.
	 */
	readonly trigger?: string;
	/** How assistive technology hears the state: a pressed button (default) or an on/off switch. */
	readonly aria?: 'pressed' | 'switch';
	/** A name for the overlay. Defaults to the element's `id`, else its tag name. */
	readonly label?: string;
}

/** Props for the switch's input element. Spread them onto it: `<button {...inputProps}>`. */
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
 * a trigger pair such as `'mouseleave|mouseenter'` powers it only while held.
 */
export function useGSwitch(wireName: string, options: SwitchOptions = {}): Switch {
	const { trigger = 'click', aria = 'pressed', label } = options;
	const { circuit } = useBoard();
	const wirePath = useWirePath(wireName);
	const state = useWire(wireName);

	// This switch's own driver, stable for its lifetime: two switches holding one wire are two
	// drivers, so one letting go leaves the other's hold in place.
	const [driver] = useState(() => Symbol(label ?? 'switch'));

	const listen = useTrigger(trigger, {
		latch: () => circuit.toggle(wirePath),
		pulse: (on) => {
			if (on) circuit.drive(wirePath, driver);
			else circuit.release(wirePath, driver);
		},
	});

	const ref = useCallback(
		(input: Element | null) => {
			if (input === null) return undefined;
			const stopListening = listen(input);
			const stopKeys = activateWithKeys(input);
			const disconnect = circuit.connect(wirePath, {
				kind: 'input',
				label: label ?? (input.id || input.tagName.toLowerCase()),
				element: input,
			});
			return () => {
				stopListening?.();
				stopKeys();
				disconnect();
				// An input removed mid-hold (hovered, then unmounted) must not hold the wire forever.
				circuit.release(wirePath, driver);
			};
		},
		[listen, circuit, wirePath, label, driver],
	);

	const inputProps: SwitchInputProps = {
		ref,
		// One ARIA vocabulary or the other, with the other's attributes absent, not `undefined`.
		...(aria === 'switch'
			? { role: 'switch', 'aria-checked': state.powered }
			: { 'aria-pressed': state.powered }),
		'data-g-power': state.powered ? 'on' : 'off',
		'data-g-edge': state.edge,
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
}

/** A switch as a component: a `button` by default, another element with `as`, or its child. */
export function GSwitch({
	wire,
	trigger,
	aria,
	label,
	as = 'button',
	asChild,
	children,
	...props
}: GSwitchProps): ReactNode {
	const { inputProps } = useGSwitch(wire, {
		...(trigger !== undefined && { trigger }),
		...(aria !== undefined && { aria }),
		...(label !== undefined && { label }),
	});
	if (asChild) {
		const tag = isValidElement(children) && typeof children.type === 'string' ? children.type : '';
		return (
			<Slot {...pressableProps(tag)} {...props} {...inputProps}>
				{children}
			</Slot>
		);
	}
	const Element = as;
	return (
		<Element
			{...(as === 'button' && { type: 'button' as const })}
			{...pressableProps(as)}
			{...props}
			{...inputProps}
		>
			{children}
		</Element>
	);
}
