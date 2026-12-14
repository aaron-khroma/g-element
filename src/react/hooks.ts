import { useCallback, useContext, useSyncExternalStore } from 'react';
import {
	resolveWirePath,
	type Circuit,
	type Connection,
	type Edge,
	type Measurement,
	type Signal,
} from '../core/index.js';
import { DeviceContext, useBoard } from './context.js';

/** The circuit from the nearest `<GCircuit>`, for reading and changing wires from app code. */
export function useCircuit(): Circuit {
	return useBoard().circuit;
}

/**
 * A wire's path: its name, bundled into the current `<GDevice>`. Inside `case-study`, `'gallery'`
 * is `'case-study/gallery'`.
 */
export function useWirePath(wireName: string): string {
	return resolveWirePath(wireName, useContext(DeviceContext));
}

/**
 * Read one value from a wire's measurement, and re-render when that value changes. Reading a
 * single value (not the whole measurement) means a component that only shows power doesn't
 * re-render when the signal changes.
 */
function useReading<T>(wireName: string, read: (measurement: Measurement) => T): T {
	const circuit = useCircuit();
	const wirePath = useWirePath(wireName);

	// A probe already has the shape React subscribes with. Memoized, so React keeps one
	// subscription until the circuit or the wire path changes.
	const subscribe = useCallback(
		(onStoreChange: () => void) => circuit.probe(wirePath, onStoreChange),
		[circuit, wirePath],
	);

	// React compares snapshots with Object.is, so this must return the selected value, not the
	// whole measurement, or every change to the wire would re-render.
	const getSnapshot = () => read(circuit.measure(wirePath));

	// A prerender reads the same circuit, so the server snapshot is the same reading.
	return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

const whole = (measurement: Measurement) => measurement;
const power = (measurement: Measurement) => measurement.powered;
const signal = (measurement: Measurement) => measurement.signal;
const edge = (measurement: Measurement) => measurement.edge;

/** A wire's whole measurement: power, signal, edge, and whether it has ever been powered. */
export function useWire(wireName: string): Measurement {
	return useReading(wireName, whole);
}

/** Whether a wire is powered. */
export function usePower(wireName: string): boolean {
	return useReading(wireName, power);
}

/** A wire's signal, or `null`. */
export function useSignal(wireName: string): Signal {
	return useReading(wireName, signal);
}

/** Where a wire is in its transition: `off`, `rising`, `on`, or `falling`. */
export function useEdge(wireName: string): Edge {
	return useReading(wireName, edge);
}

/**
 * Whether a breakpoint scope applies, re-rendering when that changes. While prerendering and
 * hydrating, only the empty scope applies, so the HTML matches. A scoped answer arrives in the
 * render right after hydration.
 */
export function useScope(scope: string): boolean {
	const { media } = useBoard();
	const subscribe = useCallback(
		(onStoreChange: () => void) => media.subscribe(scope, onStoreChange),
		[media, scope],
	);
	return useSyncExternalStore(
		subscribe,
		() => media.matches(scope),
		() => scope === '',
	);
}

const NO_CONNECTIONS: readonly Connection[] = Object.freeze([]);

/**
 * What's connected to a wire, re-rendering when that changes. Elements connect only once they're
 * attached, so while prerendering and hydrating there are none, and the HTML matches.
 */
export function useConnections(wirePath: string): readonly Connection[] {
	const circuit = useCircuit();

	// The registry tells its probes about every wire's connections, so pass on only this wire's.
	const subscribe = useCallback(
		(onStoreChange: () => void) =>
			circuit.probeConnections((changed) => {
				if (changed === wirePath) onStoreChange();
			}),
		[circuit, wirePath],
	);

	const getSnapshot = () => circuit.connections(wirePath);

	// While prerendering and hydrating, the list the HTML was made with, not the live one: a part
	// hydrated after the rest of the page (inside a Suspense boundary) would otherwise find
	// receivers already connected, and render attributes its HTML doesn't have.
	const getServerSnapshot = () => NO_CONNECTIONS;

	return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** The elements connected to a wire as receivers, in document order. */
export function receiverElements(connections: readonly Connection[]): Element[] {
	// A switch's own input is connected to the wire too, and core doesn't require an element.
	const elements = connections.flatMap(({ kind, element }) =>
		kind === 'receiver' && element instanceof Element ? [element] : [],
	);

	// Connections are listed in the order they connected, and a panel rendered later can sit
	// earlier in the page.
	return elements.sort(pageOrder);
}

/** A sort comparator putting elements in page order. */
export function pageOrder(a: Element, b: Element): number {
	// DOCUMENT_POSITION_FOLLOWING is set when `b` comes after `a`.
	return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
}
