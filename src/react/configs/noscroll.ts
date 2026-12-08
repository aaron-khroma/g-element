import { useEffect } from 'react';
import type { Circuit } from '../../core/index.js';
import { useBoard } from '../context.js';
import type { Media } from '../media.js';

/** Locks the page's scrolling while wires that claim it are on. One per `<GCircuit>`. */
export interface ScrollLock {
	/**
	 * Lock scrolling whenever `wirePath` is on, or still falling, and `scope` applies. Returns a
	 * function that withdraws the claim.
	 */
	claim(wirePath: string, scope: string): () => void;
}

interface Claim {
	readonly wirePath: string;
	readonly scope: string;
}

/**
 * The lock follows each claimed wire's power, not the part that claimed it, so every way of
 * turning the wire off releases it. It's kept through the falling edge, so the page doesn't shift
 * as its scrollbar comes back while a panel is still animating out.
 */
export function createScrollLock(circuit: Circuit, media: Media): ScrollLock {
	const claims = new Set<Claim>();
	// The root's own inline `overflow`, to put back on unlocking. `null` while unlocked.
	let saved: string | null = null;

	// Decides from every claim each time, and touches the page only when the answer changes.
	function update(): void {
		const locked = [...claims].some(({ wirePath, scope }) => {
			const { powered, edge } = circuit.measure(wirePath);
			return (powered || edge === 'falling') && media.matches(scope);
		});

		const { style } = document.documentElement;

		if (locked && saved === null) {
			saved = style.overflow;
			style.overflow = 'hidden';
		} else if (!locked && saved !== null) {
			style.overflow = saved;
			saved = null;
		}
	}

	return {
		claim(wirePath, scope) {
			// An object per call, so each withdrawal removes only its own claim, even when two
			// switches claim the same wire with the same scope.
			const claim: Claim = { wirePath, scope };
			claims.add(claim);

			const stopProbing = circuit.probe(wirePath, update);
			const stopWatching = media.subscribe(scope, update);
			// The wire may already be on.
			update();
			return () => {
				claims.delete(claim);
				stopProbing();
				stopWatching();
				update();
			};
		},
	};
}

/** Claim the page's scroll lock for a wire while mounted, and while `scope` applies (`null`: never). */
export function useNoScroll(wirePath: string, scope: string | null): void {
	const { scrollLock } = useBoard();
	useEffect(
		() => (scope === null ? undefined : scrollLock.claim(wirePath, scope)),
		[scrollLock, wirePath, scope],
	);
}
