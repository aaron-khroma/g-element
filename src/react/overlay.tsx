import { lazy, Suspense, useEffect, useMemo, useState, type ReactNode } from 'react';
import { matchesChord, parseChord } from '../overlay/chord.js';

/** Options for the overlay `<GCircuit>` opens with a key chord. */
export interface OverlayOptions {
	/** The chord that opens and closes it, such as `Alt+Shift+G` (the default) or `Ctrl+Alt+F2`. */
	readonly chord?: string;
}

export const DEFAULT_CHORD = 'Alt+Shift+G';

/** Listens for the chord and shows the overlay while it's toggled open. */
export function OverlayToggle({ chord }: { readonly chord: string }): ReactNode {
	// Parsed while rendering, so a chord that can't be read throws where `<GCircuit>` renders.
	const parsed = useMemo(() => parseChord(chord), [chord]);
	const [open, setOpen] = useState(false);

	useEffect(() => {
		const toggle = (event: KeyboardEvent) => {
			// Listening on `window`, after the event has bubbled, lets the page claim the chord
			// first with `preventDefault()`. Holding the keys down repeats the event; one toggle is
			// enough.
			if (event.defaultPrevented || event.repeat || !matchesChord(parsed, event)) return;

			// Keep a focused field from also typing the character the keys make.
			event.preventDefault();
			setOpen((wasOpen) => !wasOpen);
		};

		window.addEventListener('keydown', toggle);
		return () => window.removeEventListener('keydown', toggle);
	}, [parsed]);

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
