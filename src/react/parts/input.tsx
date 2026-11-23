import { isValidElement, useCallback, type HTMLAttributes, type ReactNode } from 'react';
import { useBoard } from '../context.js';
import { Slot } from '../slot.js';
import { activateWithKeys, pressableProps, type Pressable } from './press.js';

type RefCallback = (element: Element | null) => (() => void) | undefined;

/**
 * The ref callback for a part's input element. While the element is attached, it listens for the
 * trigger, answers Enter and Space if it isn't natively pressable, and is connected to the wire as
 * an `input`. Detaching it also releases the part's driver, so an input removed mid-hold (hovered,
 * then unmounted) can't hold its wire on forever.
 */
export function useInputRef(
	wirePath: string,
	listen: RefCallback,
	driver: symbol,
	label: string | undefined,
): RefCallback {
	const { circuit } = useBoard();
	return useCallback(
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
				circuit.release(wirePath, driver);
			};
		},
		[listen, circuit, wirePath, label, driver],
	);
}

export interface InputElementProps extends HTMLAttributes<HTMLElement> {
	readonly ref: RefCallback;
	/** The element to render. Defaults to `button`; anything else is made keyboard-pressable. */
	readonly as?: Pressable | undefined;
	/** Give the props to the single child element, instead of rendering one. */
	readonly asChild?: boolean | undefined;
}

/**
 * Render a part's input: a `<button type="button">` by default, another element with `as`, or the
 * single child with `asChild`. A non-native element also gets the role and tab stop of a button.
 */
export function InputElement({
	as = 'button',
	asChild,
	children,
	...props
}: InputElementProps): ReactNode {
	// With `asChild` there's no element of its own: the child is the input.
	if (asChild) {
		// Only an element child has a tag and an `href` to read.
		const child = isValidElement<{ href?: unknown }>(children) ? children : null;

		// A component child's `type` is its function, not a tag name, so it's treated as non-native.
		const tag = typeof child?.type === 'string' ? child.type : '';

		// The button role and tab stop go first, so the part's own props (a switch's role) win.
		return (
			<Slot {...pressableProps(tag, child?.props.href)} {...props}>
				{children}
			</Slot>
		);
	}

	const Element = as;

	// A button's default type is `submit`, which would submit a surrounding form on every press.
	return (
		<Element {...(as === 'button' && { type: 'button' })} {...pressableProps(as)} {...props}>
			{children}
		</Element>
	);
}
