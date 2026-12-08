import { useEffect, type RefObject } from 'react';
import type { Connection } from '../../core/index.js';
import { useBoard } from '../context.js';
import { receiverElements } from '../hooks.js';

/**
 * `focusout` events a closed wire has already accounted for. A panel closed by some other means
 * can still hold focus a moment, until its hiding styles blur it. That `focusout` bubbles into the
 * panels around it, which would see focus outside themselves and close too, so they skip it.
 */
const accounted = new WeakSet<Event>();

/**
 * Let the user dismiss a wire, while `scope` applies (`null`: never), as a menu or dialog is
 * dismissed:
 *
 * - **Escape** in the input or any of the wire's receivers trips the wire and refocuses the input.
 * - **Focus leaving** the input and every receiver trips it, without refocusing. That's checked a
 *   frame later, once focus has landed: tabbing from the panel back to its button stays inside.
 *
 * A wire that's already off does nothing, so a nested panel doesn't close the panels around it.
 */
export function useDismiss(
	wirePath: string,
	scope: string | null,
	input: RefObject<Element | null>,
	connections: readonly Connection[],
): void {
	const { circuit, media } = useBoard();

	// Runs again whenever something connects to the wire or leaves it, so every receiver listens.
	useEffect(() => {
		const own = input.current;
		if (scope === null || own === null) return undefined;
		const receivers = receiverElements(connections);
		const zone = [own, ...receivers];

		const engaged = () => circuit.measure(wirePath).powered && media.matches(scope);
		const inside = (node: Element | null) => zone.some((element) => element.contains(node));

		// Safari and Firefox don't focus a clicked button, so pressing the input sends focus to the
		// body. That isn't focus leaving: the press itself decides what happens.
		let pressing = false;
		const press = () => {
			pressing = true;
		};
		const lift = () => {
			pressing = false;
		};

		const escape = (event: Event) => {
			if (!(event instanceof KeyboardEvent) || event.key !== 'Escape') return;
			// Events bubble from the inside out, so the innermost open panel hears the key first.
			// Using it (preventing its default) tells the panels around it to leave it alone.
			if (event.defaultPrevented || !engaged()) return;
			event.preventDefault();
			circuit.trip(wirePath);
			if (own instanceof HTMLElement) own.focus();
		};

		// Wait a frame, until focus has landed: it may only have moved from the panel back to its
		// switch. A second `focusout` before then replaces the pending check.
		let frame = 0;
		const check = () => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(() => {
				if (engaged() && !pressing && !inside(document.activeElement)) circuit.trip(wirePath);
			});
		};

		// A closed submenu's switch sits inside the open panel around it, whose own check must still
		// run, so a switch never marks the event.
		const leaveInput = (event: Event) => {
			if (!accounted.has(event)) check();
		};

		// A closed wire's panel was closed some other way, and its hiding styles are taking focus
		// away. Marking the event keeps the panels around it from closing too.
		const leaveReceiver = (event: Event) => {
			if (accounted.has(event)) return;
			if (circuit.measure(wirePath).powered) check();
			else accounted.add(event);
		};

		own.addEventListener('pointerdown', press);
		document.addEventListener('pointerup', lift, true);
		document.addEventListener('pointercancel', lift, true);
		own.addEventListener('keydown', escape);
		own.addEventListener('focusout', leaveInput);
		for (const receiver of receivers) {
			receiver.addEventListener('keydown', escape);
			receiver.addEventListener('focusout', leaveReceiver);
		}

		return () => {
			cancelAnimationFrame(frame);
			own.removeEventListener('pointerdown', press);
			document.removeEventListener('pointerup', lift, true);
			document.removeEventListener('pointercancel', lift, true);
			own.removeEventListener('keydown', escape);
			own.removeEventListener('focusout', leaveInput);
			for (const receiver of receivers) {
				receiver.removeEventListener('keydown', escape);
				receiver.removeEventListener('focusout', leaveReceiver);
			}
		};
	}, [circuit, media, wirePath, scope, input, connections]);
}
