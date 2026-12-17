import { useState, type ReactNode } from 'react';
import {
	createCircuit,
	type Breakpoints,
	type BusSpec,
	type Schematic,
	type WireSpec,
} from '../core/index.js';
import { createScrollLock } from './configs/noscroll.js';
import { BoardContext, type Board } from './context.js';
import { createMedia, resolveBreakpoints } from './media.js';
import { DEFAULT_CHORD, DEFAULT_WIRE, OverlayToggle, type OverlayOptions } from './overlay.js';

export interface GCircuitProps {
	/** Wires' starting states: `{ menu: { powered: true }, theme: { powered: true, signal: 'auto' } }`. */
	readonly wires?: Readonly<Record<string, WireSpec>>;
	/** Groups of wires where only one conducts at a time. */
	readonly buses?: Readonly<Record<string, BusSpec>>;
	/** Breakpoint widths, over Tailwind's defaults and the page's `--breakpoint-*` variables. */
	readonly breakpoints?: Breakpoints;
	/**
	 * The overlay that draws the circuit over the page, opened with a key chord (`Alt+Shift+G`) on
	 * any page, production included, or by any switch on its wire (`/g-overlay`). Its code loads the
	 * first time it opens. `false` turns it off, for apps that keep their wiring private or use the
	 * chord for something else.
	 */
	readonly overlay?: boolean | OverlayOptions;
	readonly children?: ReactNode;
}

/**
 * Provides the circuit. It's created during the first render from `wires` and `buses`, so the
 * prerendered HTML already shows every starting state. Later changes to these props are ignored:
 * they're starting states, not controls. Give the `GCircuit` a new `key` to start over.
 */
export function GCircuit({
	wires,
	buses,
	breakpoints,
	overlay = true,
	children,
}: GCircuitProps): ReactNode {
	// Built in the first render, not in an effect, because a prerender never runs effects. The lazy
	// initializer runs once, so later renders don't build (and throw away) another circuit.
	const [board] = useState(() =>
		createBoard(
			{
				...(wires !== undefined && { wires }),
				...(buses !== undefined && { buses }),
			},
			breakpoints,
		),
	);
	return (
		<BoardContext value={board}>
			{children}
			{overlay !== false && (
				<OverlayToggle
					chord={(overlay === true ? undefined : overlay.chord) ?? DEFAULT_CHORD}
					wire={(overlay === true ? undefined : overlay.wire) ?? DEFAULT_WIRE}
				/>
			)}
		</BoardContext>
	);
}

function createBoard(schematic: Schematic, breakpoints: Breakpoints | undefined): Board {
	const circuit = createCircuit(schematic);
	const media = createMedia(resolveBreakpoints(breakpoints));
	return { circuit, media, scrollLock: createScrollLock(circuit, media), installs: new Map() };
}
