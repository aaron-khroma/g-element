import { act, fireEvent, render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { useGSwitchboard, type SwitchboardOptions } from './switchboard.js';

interface ToolbarProps extends SwitchboardOptions {
	readonly items?: readonly string[];
	readonly disabled?: readonly string[];
	readonly dir?: 'ltr' | 'rtl';
	readonly children?: ReactNode;
}

function Toolbar({
	items = ['bold', 'italic', 'underline'],
	disabled = [],
	dir,
	children,
	...options
}: ToolbarProps) {
	const { groupProps, itemProps } = useGSwitchboard(options);
	return (
		<div {...groupProps} dir={dir}>
			{items.map((item, index) => (
				<button key={item} type="button" disabled={disabled.includes(item)} {...itemProps(index)}>
					{item}
				</button>
			))}
			{children}
		</div>
	);
}

function renderToolbar(props: ToolbarProps = {}) {
	const result = render(<Toolbar {...props} />);
	const button = (name: string) => result.getByRole('button', { name });
	return { ...result, button };
}

/** Press a key on whatever has focus. */
function press(key: string, init: KeyboardEventInit = {}) {
	const target = document.activeElement;
	if (!target) throw new Error('nothing focused');
	return fireEvent.keyDown(target, { key, ...init });
}

describe('useGSwitchboard', () => {
	it('makes the group a single tab stop, at its first item', () => {
		const { button } = renderToolbar();
		expect(button('bold').tabIndex).toBe(0);
		expect(button('italic').tabIndex).toBe(-1);
		expect(button('underline').tabIndex).toBe(-1);
	});

	it('moves focus with the arrow keys, and the tab stop with it', () => {
		const { button } = renderToolbar();
		button('bold').focus();
		press('ArrowRight');
		expect(document.activeElement).toBe(button('italic'));
		expect(button('italic').tabIndex).toBe(0);
		expect(button('bold').tabIndex).toBe(-1);
		press('ArrowDown');
		expect(document.activeElement).toBe(button('underline'));
		press('ArrowUp');
		press('ArrowLeft');
		expect(document.activeElement).toBe(button('bold'));
	});

	it('wraps around at either end', () => {
		const { button } = renderToolbar();
		button('underline').focus();
		press('ArrowRight');
		expect(document.activeElement).toBe(button('bold'));
		press('ArrowLeft');
		expect(document.activeElement).toBe(button('underline'));
	});

	it('stops at the ends when it does not wrap', () => {
		const { button } = renderToolbar({ wrap: false });
		button('underline').focus();
		const unscrolled = press('ArrowRight');
		expect(document.activeElement).toBe(button('underline'));
		// The key is still the group's, so it doesn't scroll the page.
		expect(unscrolled).toBe(false);
	});

	it('goes to the first and last item with Home and End', () => {
		const { button } = renderToolbar();
		button('italic').focus();
		press('End');
		expect(document.activeElement).toBe(button('underline'));
		press('Home');
		expect(document.activeElement).toBe(button('bold'));
	});

	it('passes over disabled items', () => {
		const { button } = renderToolbar({ disabled: ['italic', 'underline'] });
		button('bold').focus();
		press('ArrowRight');
		expect(document.activeElement).toBe(button('bold'));
		press('End');
		expect(document.activeElement).toBe(button('bold'));
	});

	it('passes over items disabled with aria-disabled, which can still take focus', () => {
		// Items that stay focusable while disabled, as a toolbar's often do.
		function Items() {
			const { groupProps, itemProps } = useGSwitchboard();
			return (
				<div {...groupProps}>
					<button type="button" {...itemProps(0)}>
						cut
					</button>
					<button type="button" aria-disabled="true" {...itemProps(1)}>
						copy
					</button>
					<button type="button" {...itemProps(2)}>
						paste
					</button>
				</div>
			);
		}
		const { getByText } = render(<Items />);
		getByText('cut').focus();
		press('ArrowRight');
		expect(document.activeElement).toBe(getByText('paste'));
	});

	it('uses only its own axis of arrow keys when it has an orientation', () => {
		const { button } = renderToolbar({ orientation: 'horizontal' });
		button('bold').focus();
		expect(press('ArrowDown')).toBe(true);
		expect(document.activeElement).toBe(button('bold'));
		press('ArrowRight');
		expect(document.activeElement).toBe(button('italic'));
	});

	it('reads Left as forward in right-to-left text', () => {
		const { button } = renderToolbar({ dir: 'rtl' });
		button('bold').focus();
		press('ArrowLeft');
		expect(document.activeElement).toBe(button('italic'));
	});

	it('cancels the keys it uses, and leaves shortcuts alone', () => {
		const { button } = renderToolbar();
		button('bold').focus();

		// `fireEvent` returns false when a listener cancelled the event, as `dispatchEvent` does.
		// A key the group uses is cancelled, so the page doesn't scroll.
		expect(press('ArrowRight')).toBe(false);
		expect(document.activeElement).toBe(button('italic'));

		// With a modifier held, the key is a shortcut for something else.
		expect(press('ArrowRight', { altKey: true })).toBe(true);
		expect(document.activeElement).toBe(button('italic'));

		expect(press('a')).toBe(true);
	});

	it('leaves keys pressed outside its items alone', () => {
		const { getByRole } = render(
			<Toolbar>
				<input aria-label="Font size" />
			</Toolbar>,
		);
		const field = getByRole('textbox');
		field.focus();
		expect(press('ArrowLeft')).toBe(true);
		expect(document.activeElement).toBe(field);
	});

	it('keeps the items of a group nested inside it out of its own', () => {
		const { button } = renderToolbar({
			items: ['bold', 'italic'],
			children: <Toolbar items={['left', 'right']} />,
		});
		button('italic').focus();
		press('ArrowRight');
		expect(document.activeElement).toBe(button('bold'));
		// Inside the nested group, only that group moves focus.
		button('left').focus();
		press('ArrowRight');
		expect(document.activeElement).toBe(button('right'));
	});

	it('leaves the keys of a group nested inside one of its items to that group', () => {
		function Tree() {
			const { groupProps, itemProps } = useGSwitchboard();
			return (
				<div {...groupProps}>
					<div {...itemProps(0)}>
						fruit
						<Toolbar items={['apple', 'pear']} orientation="horizontal" />
					</div>
					<div {...itemProps(1)}>vegetables</div>
				</div>
			);
		}
		const { getByRole } = render(<Tree />);
		getByRole('button', { name: 'apple' }).focus();
		press('ArrowRight');
		expect(document.activeElement).toBe(getByRole('button', { name: 'pear' }));
		// A key the nested group doesn't use goes on to the group around it.
		press('ArrowDown');
		expect(document.activeElement?.textContent).toBe('vegetables');
	});

	it('puts the tab stop on its current item, and reports keyboard moves', () => {
		const moves: number[] = [];
		const { button } = renderToolbar({ current: 2, onMove: (index) => moves.push(index) });
		expect(button('underline').tabIndex).toBe(0);
		expect(button('bold').tabIndex).toBe(-1);
		button('underline').focus();
		press('ArrowRight');
		press('End');
		expect(moves).toEqual([0, 2]);
		// The tab stop stays where the group's owner puts it.
		act(() => button('bold').focus());
		expect(button('bold').tabIndex).toBe(-1);
	});

	it('keeps the tab stop on a current first item, wherever focus was', () => {
		const { button } = renderToolbar({ current: 0 });
		// Focusing the item re-renders the group, which `act` waits for.
		act(() => button('underline').focus());
		expect(button('bold').tabIndex).toBe(0);
		expect(button('underline').tabIndex).toBe(-1);
	});
});
