import type { Meta, StoryObj } from '@storybook/react-vite';
import { GCircuit } from '@styleeyes/g-element';
import { expect, waitFor } from 'storybook/test';
import { DeviceGrid } from './DeviceGrid.js';

/**
 * Every starting feature of GElement as a grid of labeled devices, on Gridiv's fixed square cells. The
 * number of columns follows the width of the space: 12, 10, 8, 6, or 4.
 */
const meta = {
	title: 'Demo page',
	component: DeviceGrid,
	parameters: { layout: 'fullscreen' },
	decorators: [
		(Story) => (
			<GCircuit>
				<main className="p-2">
					<Story />
				</main>
			</GCircuit>
		),
	],
} satisfies Meta<typeof DeviceGrid>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Every device's box, measured against the grid's 84px cells and 12px gaps. */
function expectSquares(canvasElement: HTMLElement, columns: number) {
	// The grid, or a clear failure if the story didn't render one.
	const grid = canvasElement.querySelector('.device-grid');
	if (!grid) throw new Error('No grid');

	// The browser's resolved column sizes, separated by spaces: one for each column.
	expect(getComputedStyle(grid).gridTemplateColumns.split(' ')).toHaveLength(columns);

	// The cells a length spans: n cells are n × 84px plus the n − 1 gaps between them, so one
	// more gap makes n × 96px.
	const cellsIn = (length: number) => (length + 12) / 96;

	for (const device of grid.querySelectorAll<HTMLElement>('[data-device]')) {
		// Named in every message, so a failure says which device is wrong.
		const name = device.dataset.device;

		// Whole cells across and down. Sizes can land a fraction off, so compare to two decimals.
		const { width, height } = device.getBoundingClientRect();
		const wide = cellsIn(width);
		const tall = cellsIn(height);
		expect(wide, `${name} is a whole number of cells wide`).toBeCloseTo(Math.round(wide), 2);
		expect(tall, `${name} is a whole number of cells tall`).toBeCloseTo(Math.round(tall), 2);

		// Nothing spills out: the device's box scrolls no taller than it shows.
		const box = device.firstElementChild;
		expect(box?.scrollHeight, `${name} fits its box`).toBeLessThanOrEqual(box?.clientHeight ?? 0);
	}
}

/** One grid at a fixed width, to see each layout whatever the window's size. */
function atColumns(columns: number): Story {
	return {
		name: `${columns} columns`,
		decorators: [
			(Story) => (
				<div style={{ width: columns * 84 + (columns - 1) * 12 }}>
					<Story />
				</div>
			),
		],
		play: ({ canvasElement }) => expectSquares(canvasElement, columns),
	};
}

/** Fills the window. Resize it to see the columns change. */
export const Page: Story = {};

export const Columns12: Story = atColumns(12);
export const Columns10: Story = atColumns(10);
export const Columns8: Story = atColumns(8);
export const Columns6: Story = atColumns(6);
export const Columns4: Story = atColumns(4);

/** The overlay: every wire on the page, and what it connects. The chord opens it, and so does the
 * shortcut in the intro, which is a switch on the overlay's wire. */
export const Wiring: Story = {
	play: async ({ canvas, userEvent }) => {
		const shortcut = canvas.getByRole('button', { name: 'Alt + Shift + G' });
		const drawn = () => document.querySelector('[data-g-overlay] [data-wire="toggle/lamp"]');

		await userEvent.click(shortcut);
		await waitFor(() => expect(drawn()).not.toBeNull());
		await expect(shortcut).toHaveAttribute('aria-pressed', 'true');

		await userEvent.keyboard('{Alt>}{Shift>}[KeyG]{/Shift}{/Alt}');
		await waitFor(() => expect(drawn()).toBeNull());
		await expect(shortcut).toHaveAttribute('aria-pressed', 'false');

		await userEvent.keyboard('{Alt>}{Shift>}[KeyG]{/Shift}{/Alt}');
		await waitFor(() => expect(drawn()).not.toBeNull());
	},
};
