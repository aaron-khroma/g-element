import { useCallback, useLayoutEffect, useRef } from 'react';
import { useBoard } from '../context.js';
import { receiverElements } from '../hooks.js';

/** Everything that can take focus. `focusFirst` tries each in turn, so disabled ones are passed over. */
const FOCUSABLE = [
	'a[href]',
	'area[href]',
	'button',
	'input:not([type="hidden"])',
	'select',
	'textarea',
	'iframe',
	'summary',
	'audio[controls]',
	'video[controls]',
	'[contenteditable]:not([contenteditable="false"])',
	'[tabindex]',
].join(', ');

/**
 * Focus the first element Tab would reach inside the first of `containers` that has one, without
 * scrolling. Elements kept out of the tab order with a negative `tabindex` are passed over, so a
 * roving-tabindex group is entered at its tab stop. Returns whether anything took focus.
 */
export function focusFirst(containers: readonly Element[]): boolean {
	for (const container of containers) {
		for (const candidate of container.querySelectorAll(FOCUSABLE)) {
			if (!(candidate instanceof HTMLElement) || candidate.tabIndex < 0) continue;
			// Hidden, disabled, and inert elements refuse focus, so asking is the surest check.
			candidate.focus({ preventScroll: true });
			if (document.activeElement === candidate) return true;
		}
	}
	return false;
}

/**
 * Focus into a wire's receivers when this part powers it on, while `scope` applies (`null`:
 * never). Call the returned function after the part's press has changed the wire. The focus moves
 * once React has committed the power, so a receiver that was `inert` while off no longer is, or
 * while the wire rises, once a receiver that was hidden has become visible.
 */
export function useFocusIn(wirePath: string, scope: string | null, powered: boolean): () => void {
	const { circuit, media } = useBoard();
	// Set by a press that powered the wire on, and taken by the commit that shows it.
	const pending = useRef(false);

	useLayoutEffect(() => {
		if (!powered || !pending.current) return undefined;
		pending.current = false;
		const receivers = receiverElements(circuit.connections(wirePath));
		// Where focus was when the press landed. If anything else moves it, the user has moved on.
		const before = document.activeElement;

		let frame = 0;
		const attempt = () => {
			if (document.activeElement !== before || focusFirst(receivers)) return;
			// A receiver that transitions `visibility` in stays hidden until the browser has started
			// its transition, a frame or two later, and hidden elements refuse focus. Receivers hold
			// the rising edge while they move, so keep trying each frame until it settles.
			if (circuit.measure(wirePath).edge === 'rising') frame = requestAnimationFrame(attempt);
		};
		attempt();
		return () => cancelAnimationFrame(frame);
	}, [circuit, wirePath, powered]);

	return useCallback(() => {
		pending.current = scope !== null && media.matches(scope);
	}, [media, scope]);
}
