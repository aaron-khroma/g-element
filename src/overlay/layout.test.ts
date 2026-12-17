import { CHIP_GAP, CHIP_HEIGHT, halfway, layoutWire, outline, type Placed } from './layout.js';

function box(left: number, top: number, width = 20, height = 10) {
	return { left, top, width, height };
}

describe('wire layout', () => {
	it('joins the centers of the wire’s elements in the order given', () => {
		const placed: Placed[] = [
			{ kind: 'input', label: 'button', box: box(0, 0) },
			{ kind: 'receiver', label: 'nav', box: box(100, 0) },
		];
		const layout = layoutWire('menu', true, null, placed);
		expect(layout?.points).toEqual([
			{ x: 10, y: 5 },
			{ x: 110, y: 5 },
		]);
		expect(layout?.boxes).toEqual([box(0, 0), box(100, 0)]);
		expect(layout?.powered).toBe(true);
	});

	it('names the wire, with its signal when it carries one', () => {
		const placed: Placed[] = [{ kind: 'receiver', label: 'html', box: box(0, 0) }];
		expect(layoutWire('theme', true, 'dark', placed)?.text).toBe('theme: dark');
		expect(layoutWire('theme', false, null, placed)?.text).toBe('theme');
	});

	it('leaves out elements that take up no space', () => {
		const placed: Placed[] = [
			{ kind: 'input', label: 'button', box: box(0, 0) },
			{ kind: 'receiver', label: 'hidden nav', box: box(0, 0, 0, 0) },
		];
		expect(layoutWire('menu', false, null, placed)?.points).toEqual([{ x: 10, y: 5 }]);
	});

	it('stacks virtual parts as chips beside the first element', () => {
		const placed: Placed[] = [
			{ kind: 'part', label: 'timer', box: null },
			{ kind: 'receiver', label: 'nav', box: box(50, 30) },
			{ kind: 'part', label: 'relay', box: null },
		];
		expect(layoutWire('menu', false, null, placed)?.chips).toEqual([
			{ label: 'timer', at: { x: 70 + CHIP_GAP, y: 30 } },
			{ label: 'relay', at: { x: 70 + CHIP_GAP, y: 30 + CHIP_HEIGHT } },
		]);
	});

	it('draws nothing for a wire with no visible element', () => {
		expect(layoutWire('menu', true, null, [{ kind: 'part', label: 'timer', box: null }])).toBe(
			null,
		);
		expect(layoutWire('menu', true, null, [])).toBe(null);
	});
});

describe('halfway along a line', () => {
	it('measures by length, not by the number of points', () => {
		// 30 across, then 10 down: 40 long, so halfway is 20 along the first segment.
		expect(
			halfway([
				{ x: 0, y: 0 },
				{ x: 30, y: 0 },
				{ x: 30, y: 10 },
			]),
		).toEqual({ x: 20, y: 0 });
	});

	it('lands on the point itself when there is one, or when they all coincide', () => {
		expect(halfway([{ x: 4, y: 2 }])).toEqual({ x: 4, y: 2 });
		expect(
			halfway([
				{ x: 4, y: 2 },
				{ x: 4, y: 2 },
			]),
		).toEqual({ x: 4, y: 2 });
	});
});

describe('outline', () => {
	it('leaves a 1px gap around the element, then a 1px line', () => {
		// The line is centered on its path, so this one covers the pixels from 1 to 2 outside the box.
		expect(outline(box(10, 20, 100, 40))).toEqual({ left: 8.5, top: 18.5, width: 103, height: 43 });
	});

	it('lands on whole pixels when the element doesn’t', () => {
		expect(outline(box(10.4, 20.6, 100.2, 40))).toEqual({
			left: 8.5,
			top: 19.5,
			width: 104,
			height: 43,
		});
	});
});
