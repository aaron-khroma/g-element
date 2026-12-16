import type { Meta, StoryObj } from '@storybook/react-vite';
import { GCircuit } from '@styleeyes/g-element';
import { expect, waitFor } from 'storybook/test';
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

/** Each device of the demo page by itself, at its 12-column size. */
const meta = {
	// The folder these stories appear under in the sidebar.
	title: 'Devices',

	// A story's `cells` is the space it gets: width and height in 84px cells. This is the default,
	// and a story can set its own.
	parameters: { cells: [4, 2] },

	// Wrapped around every story in this file.
	decorators: [
		(Story, { parameters }) => {
			// The story's own cells, or the default above. Parameters can hold anything, so
			// TypeScript is told what this one is.
			const [w, h] = parameters.cells as [number, number];

			// A circuit for the device's wires, and a box the size of its place on the grid: each
			// cell is 84px plus a 12px gap, less the gap after the last one.
			return (
				<GCircuit>
					<div style={{ width: w * 96 - 12, height: h * 96 - 12 }}>
						<Story />
					</div>
				</GCircuit>
			);
		},
	],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** A click latches the wire, and the lamp, a receiver on it, lights. */
export const Toggle: Story = {
	parameters: { cells: [2, 2] },
	render: () => <ToggleDevice />,
	play: async ({ canvas, userEvent }) => {
		const lamp = canvas.getByRole('button', { name: 'Lamp', pressed: false });
		await userEvent.click(lamp);
		await expect(lamp).toHaveAttribute('aria-pressed', 'true');
		await expect(canvas.getByTestId('lamp')).toHaveAttribute('data-g-power', 'on');
		// The edge settles once the lamp's own transition ends.
		await waitFor(() => expect(canvas.getByTestId('lamp')).toHaveAttribute('data-g-edge', 'on'));
	},
};

/** `role="switch"`, starting on. */
export const Switch: Story = {
	parameters: { cells: [2, 2] },
	render: () => <SwitchDevice />,
	play: async ({ canvas, userEvent }) => {
		const motor = canvas.getByRole('switch');
		await expect(motor).toBeChecked();
		motor.focus();
		await userEvent.keyboard(' ');
		await expect(motor).not.toBeChecked();
		await expect(canvas.getByText('off')).toBeVisible();
	},
};

/** The arrow keys move between positions, and each one is the wire's signal. */
export const RadioGroup: Story = {
	render: () => <RadioDevice />,
	play: async ({ canvas, userEvent }) => {
		const amber = canvas.getByRole('radio', { name: 'amber' });
		await expect(amber).toBeChecked();
		amber.focus();
		await userEvent.keyboard('{ArrowRight}');
		await expect(canvas.getByRole('radio', { name: 'sapphire' })).toBeChecked();
		await expect(canvas.getByTestId('gem')).toHaveAttribute('data-g-signal', 'sapphire');
		await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
		await expect(canvas.getByRole('radio', { name: 'spinel' })).toHaveFocus();
	},
};

/** One tab stop for the group, and one wire for each button. */
export const Toolbar: Story = {
	render: () => <ToolbarDevice />,
	play: async ({ canvas, userEvent }) => {
		const underline = canvas.getByRole('button', { name: 'Underline' });
		canvas.getByRole('button', { name: 'Bold' }).focus();
		await userEvent.keyboard('{End}{Enter}');
		await expect(underline).toHaveFocus();
		await expect(underline).toHaveAttribute('aria-pressed', 'true');
		const sample = canvas.getByTestId('sample');
		await expect(getComputedStyle(sample).textDecorationLine).toBe('underline');
		await expect(getComputedStyle(sample).fontWeight).toBe('700');
		await userEvent.tab();
		await expect(canvas.getByRole('toolbar')).not.toContainElement(
			document.activeElement as HTMLElement,
		);
	},
};

/** Choosing a tab powers its panel, and the box resizes to fit it. */
export const Tabs: Story = {
	parameters: { cells: [6, 3] },
	render: () => <TabsDevice />,
	play: async ({ canvas, userEvent }) => {
		canvas.getByRole('tab', { name: 'Wire', selected: true }).focus();
		await userEvent.keyboard('{ArrowRight}');
		const tab = canvas.getByRole('tab', { name: 'Switch', selected: true });
		const panel = await canvas.findByRole('tabpanel', { name: 'Switch' });
		await expect(tab).toHaveAttribute('aria-controls', panel.id);
		await waitFor(() => expect(canvas.getAllByRole('tabpanel')).toHaveLength(1));
		await waitFor(() => expect(getComputedStyle(panel).opacity).toBe('1'));
		await userEvent.tab();
		await expect(panel).toHaveFocus();
	},
};

/** Previous and next step the wire through its slides, wrapping at the ends. */
export const Carousel: Story = {
	parameters: { cells: [6, 3] },
	render: () => <CarouselDevice />,
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole('button', { name: 'Previous slide' }));
		await expect(await canvas.findByRole('group', { name: '3 of 3' })).toHaveTextContent('Tim');
		await userEvent.click(canvas.getByRole('button', { name: 'Next slide' }));
		await expect(await canvas.findByRole('group', { name: '1 of 3' })).toHaveTextContent('Amanda');
		// The slide going out leaves once it has moved away.
		await waitFor(() => expect(canvas.getAllByRole('group')).toHaveLength(1));
	},
};

/** A bus keeps one section open at a time, and its pullup opens when the others close. */
export const Accordion: Story = {
	parameters: { cells: [4, 4] },
	render: () => <AccordionDevice />,
	play: async ({ canvas, userEvent }) => {
		const pullup = canvas.getByRole('button', { name: 'Pullup', expanded: true });
		const latch = canvas.getByRole('button', { name: 'Latch' });
		await expect(pullup).toHaveAttribute('aria-disabled', 'true');

		await userEvent.click(latch);
		await expect(pullup).toHaveAttribute('aria-expanded', 'false');
		await waitFor(() => expect(canvas.queryByRole('region', { name: 'Pullup' })).toBeNull());
		await waitFor(() => expect(canvas.getByRole('region', { name: 'Latch' })).toBeVisible());

		await userEvent.click(latch);
		await expect(pullup).toHaveAttribute('aria-expanded', 'true');
	},
};

export const Disclosure: Story = {
	render: () => <DisclosureDevice />,
	play: async ({ canvas, userEvent }) => {
		const button = canvas.getByRole('button', { expanded: false });
		await userEvent.click(button);
		const box = document.getElementById('details-fold');
		await expect(button).toHaveAttribute('aria-controls', 'details-fold');
		await waitFor(() => expect(box?.offsetHeight).toBeGreaterThan(30));
		await userEvent.click(button);
		await waitFor(() => expect(box?.offsetHeight).toBe(0));
		await waitFor(() => expect(box).toBeEmptyDOMElement());
	},
};

/** The tip stays while the pointer is on it, and Escape closes it. */
export const Tooltip: Story = {
	render: () => <TooltipDevice />,
	play: async ({ canvas, userEvent }) => {
		const trigger = canvas.getByRole('button', { name: 'sample-and-hold' });
		const tip = document.getElementById('hold-tip') as HTMLElement;
		await expect(trigger).toHaveAccessibleDescription('It stays while you’re on it.');
		await expect(tip).not.toBeVisible();

		if (matchMedia('(width >= 48rem)').matches) {
			await userEvent.hover(trigger);
			await waitFor(() => expect(tip).toBeVisible());
			await userEvent.hover(tip);
			// Longer than the trigger's release delay: the hold is what keeps it open now.
			await new Promise((resolve) => setTimeout(resolve, 500));
			await expect(tip).toBeVisible();
			await userEvent.unhover(tip);
			await waitFor(() => expect(tip).not.toBeVisible());
		}

		trigger.focus();
		await waitFor(() => expect(tip).toBeVisible());
		await userEvent.keyboard('{Escape}');
		await waitFor(() => expect(tip).not.toBeVisible());
		await expect(trigger).toHaveFocus();
	},
};

/** Opens into its first item, and gives focus back when it closes. */
export const MenuButton: Story = {
	render: () => <MenuDevice />,
	play: async ({ canvas, userEvent }) => {
		// Find the button as a screen reader would: by its role and its accessible name.
		const button = canvas.getByRole('button', { name: 'Actions' });

		// Open the menu from the keyboard. Focus moves onto its first item once the menu has
		// mounted, which takes a moment, so wait for it.
		button.focus();
		await userEvent.keyboard('{Enter}');
		await waitFor(() => expect(canvas.getByRole('menuitem', { name: 'Duplicate' })).toHaveFocus());

		// Choose the second item. Focus is back on the button at once.
		await userEvent.keyboard('{ArrowDown}{Enter}');
		await expect(button).toHaveFocus();

		// The menu leaves once its exit transition ends, and the status shows the choice.
		await waitFor(() => expect(canvas.queryByRole('menu')).toBeNull());
		await expect(canvas.getByRole('status')).toHaveTextContent('Rename');

		// Opened again, it starts at the first item, not at the one chosen last.
		await userEvent.keyboard('{Enter}');
		await waitFor(() => expect(canvas.getByRole('menuitem', { name: 'Duplicate' })).toHaveFocus());

		// Escape closes it, and focus goes back to the button, which says it's collapsed.
		await userEvent.keyboard('{Escape}');
		await expect(button).toHaveFocus();
		await expect(button).toHaveAttribute('aria-expanded', 'false');
		await waitFor(() => expect(canvas.queryByRole('menu')).toBeNull());
	},
};

export const Alert: Story = {
	render: () => <AlertDevice />,
	play: async ({ canvas, userEvent }) => {
		// The live region is there before its message, or a screen reader would miss it.
		const alert = canvas.getByRole('alert');
		await expect(alert).toBeEmptyDOMElement();
		await userEvent.click(canvas.getByRole('button', { name: 'Overload' }));
		await expect(alert).toHaveTextContent('Too much current.');
	},
};

/** Hover or focus a verb to change the word. With reduced motion, words swap without moving. */
export const Tagline: Story = {
	parameters: { cells: [8, 2] },
	render: () => <TaglineDevice />,
	play: async ({ canvas, userEvent }) => {
		const word = canvas.getByTestId('word');
		await expect(word).toHaveTextContent(/^style$/);

		const animate = canvas.getByRole('link', { name: 'Animate' });
		await userEvent.hover(animate);
		await waitFor(() => expect(word).toHaveTextContent(/^motion$/));
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
			await expect(word.getAnimations({ subtree: true })).toEqual([]);
		}
		await userEvent.unhover(animate);
		await waitFor(() => expect(word).toHaveTextContent(/^style$/));

		// From the keyboard, each verb hands over to the next.
		canvas.getByRole('link', { name: 'Illustrate' }).focus();
		await waitFor(() => expect(word).toHaveTextContent(/^stories$/));
		await userEvent.tab();
		await waitFor(() => expect(word).toHaveTextContent(/^brands$/));
		(document.activeElement as HTMLElement).blur();
		await waitFor(() => expect(word).toHaveTextContent(/^style$/));
	},
};
