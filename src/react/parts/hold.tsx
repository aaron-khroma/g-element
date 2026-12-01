import { useCallback, useState, type HTMLAttributes, type ReactNode, type Ref } from 'react';
import { useBoard } from '../context.js';
import { useWirePath } from '../hooks.js';
import { Slot, useMergedRef } from '../slot.js';

type RefCallback = (element: Element | null) => (() => void) | undefined;

export interface HoldOptions {
	/**
	 * How long the wire stays held after the pointer and focus have both left, in milliseconds, so
	 * they can cross a gap (from a menu's button to its panel, say). Defaults to 300.
	 */
	readonly releaseDelay?: number;
	/** A name for the overlay. Defaults to the element's `id`, else its tag name. */
	readonly label?: string;
}

/** Props for the element that holds the wire. Spread them onto it: `<nav {...holdProps}>`. */
export interface HoldProps {
	readonly ref: RefCallback;
}

export interface Hold {
	readonly holdProps: HoldProps;
}

/**
 * Keep a wire on while an element is hovered or has focus inside it. A hold never turns a wire on:
 * it only sustains one that was already on when the pointer or focus arrived, as a menu's panel
 * keeps the menu open after the pointer leaves the button that opened it.
 */
export function useGHold(wireName: string, options: HoldOptions = {}): Hold {
	const { releaseDelay = 300, label } = options;
	const { circuit } = useBoard();
	const wirePath = useWirePath(wireName);

	// This hold's own driver, so it lets go of only its own hold on the wire.
	const [driver] = useState(() => Symbol(label ?? 'hold'));

	const ref = useCallback(
		(element: Element | null) => {
			if (element === null) return undefined;

			// Per element, in this closure, since nothing renders from them. Tracked apart, so the
			// pointer leaving while focus stays inside keeps the hold.
			let hovered = false;
			let focused = false;

			// Sustain-only, so a hold never turns a wire on. Driving again also cancels a release
			// still waiting out its delay.
			const update = () => {
				if (hovered || focused) circuit.drive(wirePath, driver, { sustainOnly: true });
				else circuit.release(wirePath, driver, { delay: releaseDelay });
			};

			const enter = () => {
				hovered = true;
				update();
			};
			const leave = () => {
				hovered = false;
				update();
			};
			const focusIn = () => {
				focused = true;
				update();
			};
			// Focus moving between two elements inside the hold leaves it focused.
			const focusOut = (event: Event) => {
				const next = event instanceof FocusEvent ? event.relatedTarget : null;
				focused = next instanceof Node && element.contains(next);
				update();
			};

			element.addEventListener('mouseenter', enter);
			element.addEventListener('mouseleave', leave);
			element.addEventListener('focusin', focusIn);
			element.addEventListener('focusout', focusOut);
			const disconnect = circuit.connect(wirePath, {
				kind: 'input',
				label: label ?? (element.id || element.tagName.toLowerCase()),
				element,
			});

			// A hold removed while hovered lets go at once, with nothing left to cross to.
			return () => {
				element.removeEventListener('mouseenter', enter);
				element.removeEventListener('mouseleave', leave);
				element.removeEventListener('focusin', focusIn);
				element.removeEventListener('focusout', focusOut);
				disconnect();
				circuit.release(wirePath, driver);
			};
		},
		[circuit, wirePath, driver, releaseDelay, label],
	);

	return { holdProps: { ref } };
}

export interface GHoldProps extends HTMLAttributes<HTMLElement>, HoldOptions {
	readonly wire: string;
	/** Give the hold's props to the single child element, instead of rendering a `div`. */
	readonly asChild?: boolean;
	readonly ref?: Ref<Element>;
}

/**
 * A hold as a component: a `div`, or its child with `asChild`. To make a panel both a hold and a
 * receiver, nest them with `asChild`: `<GReceiver wire="menu" asChild><GHold wire="menu" asChild>…`.
 */
export function GHold({
	wire,
	releaseDelay,
	label,
	asChild,
	children,
	ref,
	...props
}: GHoldProps): ReactNode {
	const { holdProps } = useGHold(wire, {
		...(releaseDelay !== undefined && { releaseDelay }),
		...(label !== undefined && { label }),
	});
	const merged = useMergedRef(ref, holdProps.ref);
	const Element = asChild ? Slot : 'div';
	return (
		<Element {...props} ref={merged}>
			{children}
		</Element>
	);
}
