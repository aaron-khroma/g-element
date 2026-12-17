import {
	AccordionDevice,
	AlertDevice,
	CarouselDevice,
	DisclosureDevice,
	MenuDevice,
	RadioDevice,
	SwitchDevice,
	TabsDevice,
	TaglineDevice,
	ToggleDevice,
	ToolbarDevice,
	TooltipDevice,
} from '@styleeyes/g-element/demo';
import type { CSSProperties, ReactNode } from 'react';
import { IntroDevice } from './IntroDevice.js';
import './device-grid.css';

/** A place in the grid, in cells: column and row (from 1), then width and height. */
type Place = readonly [x: number, y: number, w: number, h: number];

/** Where a device sits at each column count. */
type Layouts = Readonly<Record<12 | 10 | 8 | 6 | 4, Place>>;

interface Placed {
	readonly name: string;
	readonly content: ReactNode;
	readonly layouts: Layouts;
}

/** Every device in reading order, which is also the order Tab visits them in. */
// prettier-ignore
export const DEVICES: readonly Placed[] = [
	{ name: 'intro',      content: <IntroDevice />,      layouts: { 12: [1, 1, 4, 2],  10: [1, 1, 4, 2],   8: [1, 1, 8, 2],   6: [1, 1, 6, 2],   4: [1, 1, 4, 2] } },
	{ name: 'tagline',    content: <TaglineDevice />,    layouts: { 12: [5, 1, 8, 2],  10: [5, 1, 6, 2],   8: [1, 3, 8, 2],   6: [1, 3, 6, 2],   4: [1, 3, 4, 3] } },
	{ name: 'toggle',     content: <ToggleDevice />,     layouts: { 12: [1, 3, 2, 2],  10: [1, 3, 2, 2],   8: [1, 5, 2, 2],   6: [1, 5, 3, 2],   4: [1, 6, 2, 2] } },
	{ name: 'switch',     content: <SwitchDevice />,     layouts: { 12: [3, 3, 2, 2],  10: [3, 3, 2, 2],   8: [3, 5, 2, 2],   6: [4, 5, 3, 2],   4: [3, 6, 2, 2] } },
	{ name: 'radio',      content: <RadioDevice />,      layouts: { 12: [5, 3, 4, 2],  10: [5, 3, 6, 2],   8: [5, 5, 4, 2],   6: [1, 7, 6, 2],   4: [1, 8, 4, 2] } },
	{ name: 'toolbar',    content: <ToolbarDevice />,    layouts: { 12: [9, 3, 4, 2],  10: [1, 5, 4, 3],   8: [1, 7, 8, 2],   6: [1, 9, 6, 2],   4: [1, 10, 4, 2] } },
	{ name: 'tabs',       content: <TabsDevice />,       layouts: { 12: [1, 5, 6, 3],  10: [5, 5, 6, 3],   8: [1, 9, 8, 2],   6: [1, 11, 6, 2],  4: [1, 12, 4, 3] } },
	{ name: 'carousel',   content: <CarouselDevice />,   layouts: { 12: [7, 5, 6, 3],  10: [1, 8, 6, 4],   8: [1, 11, 8, 3],  6: [1, 13, 6, 3],  4: [1, 15, 4, 3] } },
	{ name: 'accordion',  content: <AccordionDevice />,  layouts: { 12: [1, 8, 4, 4],  10: [7, 8, 4, 4],   8: [1, 14, 4, 4],  6: [1, 16, 6, 3],  4: [1, 18, 4, 4] } },
	{ name: 'disclosure', content: <DisclosureDevice />, layouts: { 12: [5, 8, 4, 2],  10: [1, 12, 5, 2],  8: [5, 14, 4, 2],  6: [1, 19, 6, 2],  4: [1, 22, 4, 2] } },
	{ name: 'tooltip',    content: <TooltipDevice />,    layouts: { 12: [5, 10, 4, 2], 10: [6, 12, 5, 2],  8: [5, 16, 4, 2],  6: [1, 21, 6, 2],  4: [1, 24, 4, 2] } },
	{ name: 'menu',       content: <MenuDevice />,       layouts: { 12: [9, 8, 4, 2],  10: [1, 14, 5, 2],  8: [1, 18, 4, 2],  6: [1, 23, 6, 2],  4: [1, 26, 4, 2] } },
	{ name: 'alert',      content: <AlertDevice />,      layouts: { 12: [9, 10, 4, 2], 10: [6, 14, 5, 2],  8: [5, 18, 4, 2],  6: [1, 25, 6, 2],  4: [1, 28, 4, 2] } },
];

/**
 * The demo page: every device, on Gridiv's grid of square cells. The space above and below is
 * wider than the gaps between devices, to mark where the page starts and ends.
 */
export function DeviceGrid() {
	return (
		<div className="device-grid-box py-8">
			<div className="device-grid">
				{DEVICES.map(({ name, content, layouts }) => (
					<div key={name} data-device={name} style={places(layouts)}>
						{content}
					</div>
				))}
			</div>
		</div>
	);
}

/** Each layout as a CSS variable holding a `grid-area`, for the grid's container queries to pick from. */
function places(layouts: Layouts): CSSProperties {
	return Object.fromEntries(
		Object.entries(layouts).map(([columns, [x, y, w, h]]) => [
			`--at-${columns}`,
			`${y} / ${x} / span ${h} / span ${w}`,
		]),
	);
}
