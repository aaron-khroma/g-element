import type { ConnectionKind, Signal } from '../core/index.js';

/** An element's box in viewport coordinates, as `getBoundingClientRect()` gives it. */
export interface Box {
	readonly left: number;
	readonly top: number;
	readonly width: number;
	readonly height: number;
}

export interface Point {
	readonly x: number;
	readonly y: number;
}

/** A connection ready to draw: its box, or `null` for a virtual part with no element. */
export interface Placed {
	readonly kind: ConnectionKind;
	readonly label: string;
	readonly box: Box | null;
}

/** A small label for a virtual part, drawn next to the first element on its wire. */
export interface Chip {
	readonly label: string;
	readonly at: Point;
}

/** Everything the overlay draws for one wire. */
export interface WireLayout {
	readonly wirePath: string;
	readonly powered: boolean;
	/** The wire's path, and its signal when it carries one: `theme: dark`. */
	readonly text: string;
	/** The boxes of the wire's visible elements, in page order. */
	readonly boxes: readonly Box[];
	/** The center of each box, joined in order to draw the wire. */
	readonly points: readonly Point[];
	/** Where the text goes: halfway along the wire, measured by length. */
	readonly textAt: Point;
	readonly chips: readonly Chip[];
}

/** How far a chip sits from the element it's next to, and how far apart chips are stacked. */
export const CHIP_GAP = 4;
export const CHIP_HEIGHT = 18;

/**
 * Lay out one wire from its connections, with elements already in page order. Elements that take
 * up no space (hidden with `display: none`, or not rendered yet) are left out. Returns `null` when
 * nothing on the wire can be drawn.
 */
export function layoutWire(
	wirePath: string,
	powered: boolean,
	signal: Signal,
	placed: readonly Placed[],
): WireLayout | null {
	const boxes = placed.flatMap(({ box }) =>
		box !== null && (box.width > 0 || box.height > 0) ? [box] : [],
	);

	// With no visible element there's nowhere to draw the wire, or to put its chips.
	const first = boxes[0];
	if (first === undefined) return null;

	const points: [Point, ...Point[]] = [center(first), ...boxes.slice(1).map(center)];

	// Virtual parts stack downward from the first element's top-right corner.
	const chips = placed
		.filter(({ box }) => box === null)
		.map(({ label }, index) => ({
			label,
			at: { x: first.left + first.width + CHIP_GAP, y: first.top + index * CHIP_HEIGHT },
		}));

	return {
		wirePath,
		powered,
		text: signal === null ? wirePath : `${wirePath}: ${signal}`,
		boxes,
		points,
		textAt: halfway(points),
		chips,
	};
}

/** How far the dotted outline's line is from the element it surrounds: a 1px gap, then half the line. */
const OUTLINE_OFFSET = 1.5;

/**
 * Where to draw a 1px line around a box, with 1px of space between them. An SVG line is centered on its
 * path, so whole-pixel edges put the line exactly on a row of pixels.
 */
export function outline(box: Box): Box {
	const left = Math.round(box.left);
	const top = Math.round(box.top);
	return {
		left: left - OUTLINE_OFFSET,
		top: top - OUTLINE_OFFSET,
		width: Math.round(box.left + box.width) - left + 2 * OUTLINE_OFFSET,
		height: Math.round(box.top + box.height) - top + 2 * OUTLINE_OFFSET,
	};
}

function center(box: Box): Point {
	return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

/** The point halfway along a line through `points`, by length, not by count of points. */
export function halfway(points: readonly [Point, ...Point[]]): Point {
	// Each pair of neighboring points is a segment.
	const segments: { start: Point; end: Point; length: number }[] = [];
	let start = points[0];
	for (const end of points.slice(1)) {
		segments.push({ start, end, length: Math.hypot(end.x - start.x, end.y - start.y) });
		start = end;
	}

	// The distance still to cover: half of the whole line's length.
	let remaining = segments.reduce((whole, { length }) => whole + length, 0) / 2;

	// Walk the segments, using up their lengths, until one is long enough to hold the halfway mark.
	// A segment of no length can't hold it, which also keeps the division below away from zero.
	for (const { start, end, length } of segments) {
		if (remaining <= length && length > 0) {
			// How far along this segment the mark falls, from 0 at its start to 1 at its end.
			const fraction = remaining / length;
			return {
				x: start.x + (end.x - start.x) * fraction,
				y: start.y + (end.y - start.y) * fraction,
			};
		}
		remaining -= length;
	}

	// One point, or every point in the same place.
	return points[0];
}
