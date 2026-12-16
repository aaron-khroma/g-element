import {
	useCallback,
	useRef,
	useState,
	type HTMLAttributes,
	type ReactNode,
	type Ref,
} from 'react';
import type { Edge, Measurement } from '../../core/index.js';
import { useDismiss } from '../configs/dismiss.js';
import { useFocusIn } from '../configs/focusin.js';
import { useNoScroll } from '../configs/noscroll.js';
import { useBoard } from '../context.js';
import { receiverElements, useConnections, useWire, useWirePath } from '../hooks.js';
import { useTrigger } from '../listeners.js';
import { configScope, type Config } from '../media.js';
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
	/**
	 * How assistive technology hears the state: a pressed button (the default), an on/off switch, or
	 * a button that expands what it controls (the default with `dismiss`). `expanded` also points
	 * `aria-controls` at the wire's receivers that have an `id`, once hydrated. `none` says nothing,
	 * for an input whose state isn't the point: a link that previews something while hovered (where
	 * `aria-pressed` isn't allowed), or a tooltip's trigger.
	 */
	readonly aria?: 'pressed' | 'switch' | 'expanded' | 'none';
	/**
	 * Escape in the switch or its wire's receivers turns the wire off and refocuses the switch, and
	 * focus leaving them all turns it off, as a menu or dialog is dismissed. `true` everywhere, or
	 * a breakpoint scope (`'max-md'`) only there.
	 */
	readonly dismiss?: Config;
	/**
	 * When this switch turns its wire on, focus the first element Tab would reach in the wire's
	 * first receiver. `true` everywhere, or a breakpoint scope only there.
	 */
	readonly focusin?: Config;
	/**
	 * Lock the page's scrolling while the wire is on, and until it has finished falling. `true`
	 * everywhere, or a breakpoint scope only there: `noscroll="max-md"` for a full-screen mobile
	 * menu.
	 */
	readonly noscroll?: Config;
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
	readonly 'aria-expanded'?: boolean;
	readonly 'aria-controls'?: string;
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
	const { trigger = 'click', signal, releaseDelay = 0, label } = options;
	const dismiss = configScope(options.dismiss);
	const aria = options.aria ?? (dismiss === null ? 'pressed' : 'expanded');
	const { circuit } = useBoard();
	const wirePath = useWirePath(wireName);
	const state = useWire(wireName);
	const connections = useConnections(wirePath);

	// The input element, for the configs to listen on and focus.
	const input = useRef<Element | null>(null);
	useDismiss(wirePath, dismiss, input, connections);
	useNoScroll(wirePath, configScope(options.noscroll));
	const focusIn = useFocusIn(wirePath, configScope(options.focusin), state.powered);

	// Changes the wire, and asks for focus to move in if that turned it on.
	const work = (change: () => void) => {
		const before = circuit.measure(wirePath).powered;
		change();
		if (!before && circuit.measure(wirePath).powered) focusIn();
	};

	// This switch's own driver, stable for its lifetime: two switches holding one wire are two
	// drivers, so one letting go leaves the other's hold in place.
	const [driver] = useState(() => Symbol(label ?? signal ?? 'switch'));

	// What the switch sends with its power. Left out, not `undefined`, when it has no signal.
	const sent = signal === undefined ? {} : { signal };

	const listen = useTrigger(trigger, {
		latch: () => work(() => circuit.toggle(wirePath, sent)),
		pulse: (on) => {
			if (on) work(() => circuit.drive(wirePath, driver, sent));
			else circuit.release(wirePath, driver, { delay: releaseDelay });
		},
	});
	const connect = useInputRef(wirePath, listen, driver, label);
	const ref = useCallback(
		(element: Element | null) => {
			input.current = element;
			const disconnect = connect(element);
			return () => {
				input.current = null;
				disconnect?.();
			};
		},
		[connect],
	);

	// Whether the wire's state is this switch's. The signal is held while the wire falls, so a
	// switch whose signal is going out still sees its own falling edge.
	const sending = signal === undefined || state.signal === signal;

	// The receivers an `expanded` switch controls. None until hydrated, since ids are read from
	// the connected elements.
	const controls = receiverElements(connections)
		.map((element) => element.id)
		.filter((id) => id !== '')
		.join(' ');
	const pressed = state.powered && sending;

	const inputProps: SwitchInputProps = {
		ref,
		// One ARIA vocabulary, with the others' attributes absent, not `undefined`.
		...ariaProps(aria, pressed, controls),
		'data-g-power': pressed ? 'on' : 'off',
		'data-g-edge': sending ? state.edge : 'off',
	};
	return { inputProps, state };
}

function ariaProps(
	aria: NonNullable<SwitchOptions['aria']>,
	pressed: boolean,
	controls: string,
): Pick<
	SwitchInputProps,
	'role' | 'aria-checked' | 'aria-pressed' | 'aria-expanded' | 'aria-controls'
> {
	if (aria === 'none') return {};
	if (aria === 'switch') return { role: 'switch', 'aria-checked': pressed };
	if (aria === 'pressed') return { 'aria-pressed': pressed };
	return { 'aria-expanded': pressed, ...(controls !== '' && { 'aria-controls': controls }) };
}

export interface GSwitchProps
	extends
		Omit<
			HTMLAttributes<HTMLElement>,
			'role' | 'aria-pressed' | 'aria-checked' | 'aria-expanded' | 'aria-controls'
		>,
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
	dismiss,
	focusin,
	noscroll,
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
		...(dismiss !== undefined && { dismiss }),
		...(focusin !== undefined && { focusin }),
		...(noscroll !== undefined && { noscroll }),
		...(label !== undefined && { label }),
	});
	const merged = useMergedRef(ref, inputProps.ref);
	return (
		<InputElement as={as} asChild={asChild} {...props} {...inputProps} ref={merged}>
			{children}
		</InputElement>
	);
}
