import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { Circuit, Connection } from '../core/index.js';
import { pageOrder, useCircuit } from '../react/hooks.js';
import { CHIP_HEIGHT, layoutWire, outline, type Placed, type WireLayout } from './layout.js';

/**
 * Draws the circuit over the page: each wire as a one-pixel line through its elements, dotted
 * until it's powered and glowing while it is, with its name and signal halfway along. `<GCircuit>` loads it the first time its chord
 * is pressed and renders it while it's open, so it only measures while it's showing.
 */
export function GOverlay(): ReactNode {
	const circuit = useCircuit();
	const [wires, setWires] = useState<readonly WireLayout[]>([]);

	useEffect(() => {
		// Anything that can move an element or change a wire asks for a new measurement, and one
		// measurement per frame answers all of them.
		let frame = 0;
		const remeasure = () => {
			if (frame !== 0) return;
			frame = requestAnimationFrame(() => {
				frame = 0;
				setWires(measureCircuit(circuit));
			});
		};

		remeasure();
		const detachWires = circuit.probeAll(remeasure);
		const detachConnections = circuit.probeConnections(remeasure);

		// Capturing hears scrolls inside any scrolling element too, since scroll events don't bubble.
		window.addEventListener('scroll', remeasure, { capture: true, passive: true });
		window.addEventListener('resize', remeasure);

		return () => {
			cancelAnimationFrame(frame);
			detachWires();
			detachConnections();
			window.removeEventListener('scroll', remeasure, { capture: true });
			window.removeEventListener('resize', remeasure);
		};
	}, [circuit]);

	// A portal renders its children into another DOM node, here the end of `<body>`, outside every
	// element the app styles or clips. In React's tree they stay right here, so context, state, and
	// events work as they would anywhere else.
	return createPortal(
		<svg
			data-g-overlay=""
			// A picture of the page's own elements, which screen readers already have.
			aria-hidden="true"
			style={{
				// Pinned to the viewport and covering it, so the SVG's coordinates are the viewport's,
				// the same ones getBoundingClientRect() measures in.
				position: 'fixed',
				inset: 0,
				width: '100%',
				height: '100%',
				// Labels near an edge spill past it instead of being cut off.
				overflow: 'visible',
				// Clicks and hovers pass through to the page underneath.
				pointerEvents: 'none',
				// Above anything the page stacks: the largest z-index browsers accept.
				zIndex: 2147483647,
				// Every line and label is drawn in `currentColor`, so this one color styles them all.
				color: 'var(--g-overlay-color, #ff2e88)',
				font: '11px/1 ui-monospace, SFMono-Regular, Menlo, monospace',
			}}
		>
			{wires.map((wire) => (
				<WireDrawing key={wire.wirePath} wire={wire} />
			))}
		</svg>,

		document.body,
	);
}

/** 1px dots, 1px apart, starting half a pixel in so that each one fills a pixel of the screen. */
const DOTTED = { strokeDasharray: '1 1', strokeDashoffset: -0.5 };

/** The middle of the pixel at `at`, where a 1px line is drawn sharpest. */
const pixel = (at: number) => Math.floor(at) + 0.5;

function WireDrawing({ wire }: { readonly wire: WireLayout }): ReactNode {
	const { powered, boxes, points, textAt, chips } = wire;

	return (
		<g
			data-wire={wire.wirePath}
			data-powered={powered ? 'on' : 'off'}
			style={powered ? { filter: 'drop-shadow(0 0 3px currentColor)' } : undefined}
		>
			{boxes.map(outline).map((box, index) => (
				<rect
					key={index}
					x={box.left}
					y={box.top}
					width={box.width}
					height={box.height}
					fill="none"
					stroke="currentColor"
					{...DOTTED}
				/>
			))}

			{points.length > 1 && (
				<polyline
					points={points.map(({ x, y }) => `${pixel(x)},${pixel(y)}`).join(' ')}
					fill="none"
					stroke="currentColor"
					strokeLinejoin="round"
					{...(!powered && DOTTED)}
				/>
			)}
			{points.map(({ x, y }, index) => (
				// An indicator light, 6px across: filled while powered, and outlined until then.
				<circle
					key={index}
					cx={pixel(x)}
					cy={pixel(y)}
					r={2.5}
					fill={powered ? 'currentColor' : 'Canvas'}
					stroke="currentColor"
				/>
			))}

			<Label x={textAt.x} y={textAt.y - 6} anchor="middle">
				{wire.text}
			</Label>

			{chips.map((chip, index) => (
				<g key={index} data-chip={chip.label}>
					<rect
						x={pixel(chip.at.x)}
						y={pixel(chip.at.y)}
						width={chip.label.length * 7 + 10}
						height={CHIP_HEIGHT - 4}
						fill="Canvas"
						stroke="currentColor"
					/>
					<Label x={chip.at.x + 5} y={chip.at.y + 10} anchor="start">
						{chip.label}
					</Label>
				</g>
			))}
		</g>
	);
}

/** Text with a halo in the page's background color (`Canvas`), so it reads over anything. */
function Label(props: {
	readonly x: number;
	readonly y: number;
	readonly anchor: 'start' | 'middle';
	readonly children: string;
}): ReactNode {
	return (
		<text
			x={props.x}
			y={props.y}
			textAnchor={props.anchor}
			fill="currentColor"
			stroke="Canvas"
			strokeWidth={3}
			paintOrder="stroke"
		>
			{props.children}
		</text>
	);
}

/** Lay out every wire that has a connection. */
export function measureCircuit(circuit: Circuit): WireLayout[] {
	return circuit.wirePaths().flatMap((wirePath) => {
		const { powered, signal } = circuit.measure(wirePath);
		const layout = layoutWire(wirePath, powered, signal, place(circuit.connections(wirePath)));
		return layout === null ? [] : [layout];
	});
}

/** Measure a wire's elements in page order, followed by its virtual parts, which have no box. */
function place(connections: readonly Connection[]): Placed[] {
	const real = connections.flatMap((connection) =>
		connection.element instanceof Element ? [{ ...connection, element: connection.element }] : [],
	);
	real.sort((a, b) => pageOrder(a.element, b.element));

	return [
		...real.map(({ kind, label, element }) => ({
			kind,
			label,
			box: element.getBoundingClientRect(),
		})),
		...connections
			.filter(({ element }) => !(element instanceof Element))
			.map(({ kind, label }) => ({ kind, label, box: null })),
	];
}
