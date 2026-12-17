import { lazy, Suspense, useEffect, useMemo, type ReactNode } from 'react';
import { resolveWirePath } from '../core/index.js';
import { matchesChord, parseChord } from '../overlay/chord.js';
import { useCircuit, usePower } from './hooks.js';

/** Options for the overlay `<GCircuit>` opens with a key chord or a switch on its wire. */
export interface OverlayOptions {
	/** The chord that opens and closes it, such as `Alt+Shift+G` (the default) or `Ctrl+Alt+F2`. */
	readonly chord?: string;
	/**
	 * The wire that holds it open, named from the root (`g-overlay` by default). Any switch can drive
	 * it, such as `<GSwitch wire="/g-overlay">` for visitors without a keyboard.
	 */
	readonly wire?: string;
}

export const DEFAULT_CHORD = 'Alt+Shift+G';
export const DEFAULT_WIRE = 'g-overlay';

/**
 * Shows the overlay while its wire is powered, and toggles the wire with the chord. Being a wire, it
 * opens from any switch on it too, and those switches show whether it's open.
 */
export function OverlayToggle({
	chord,
	wire,
}: {
	readonly chord: string;
	readonly wire: string;
}): ReactNode {
	// Parsed while rendering, so a chord or wire name that can't be read throws where `<GCircuit>`
	// renders. `<GCircuit>` sits outside every device, so the wire's name is its path.
	const parsed = useMemo(() => parseChord(chord), [chord]);
	const wirePath = resolveWirePath(wire);
	const circuit = useCircuit();
	const open = usePower(wirePath);

	// The overlay is the wire's receiver, drawn as a chip beside the switches that open it.
	useEffect(
		() => circuit.connect(wirePath, { kind: 'receiver', label: 'GOverlay' }),
		[circuit, wirePath],
	);

	useEffect(() => {
		const toggle = (event: KeyboardEvent) => {
			// Listening on `window`, after the event has bubbled, lets the page claim the chord
			// first with `preventDefault()`. Holding the keys down repeats the event; one toggle is
			// enough.
			if (event.defaultPrevented || event.repeat || !matchesChord(parsed, event)) return;

			// Keep a focused field from also typing the character the keys make.
			event.preventDefault();
			circuit.toggle(wirePath);
		};

		window.addEventListener('keydown', toggle);
		return () => window.removeEventListener('keydown', toggle);
	}, [circuit, parsed, wirePath]);

	return open && <LoadedOverlay />;
}

// Imported the first time the overlay opens. App bundlers put a dynamic import in a chunk of its
// own, so a page whose visitors never press the chord never downloads the overlay.
const GOverlay = lazy(async () => {
	const { GOverlay } = await import('../overlay/GOverlay.js');
	// `lazy` expects a module whose default export is the component, and ours is named.
	return { default: GOverlay };
});

/** The overlay, once its code has loaded. Until then it shows nothing, and the page stays as it is. */
function LoadedOverlay(): ReactNode {
	// Without a boundary here, the suspension would reach the root, and React would hold back every
	// update to the page until the code arrived.
	return (
		<Suspense fallback={null}>
			<GOverlay />
		</Suspense>
	);
}
