import { act, fireEvent, render } from '@testing-library/react';
import { useLayoutEffect } from 'react';
import { renderToString } from 'react-dom/server';
import type { Circuit, WireSpec } from '../../core/index.js';
import { GCircuit } from '../GCircuit.js';
import { useCircuit } from '../hooks.js';
import { GSwitch, type GSwitchProps } from './switch.js';

let circuit: Circuit;
const keep = (found: Circuit) => {
	circuit = found;
};
function Grab() {
	const found = useCircuit();
	useLayoutEffect(() => keep(found), [found]);
	return null;
}

function renderSwitch(props: Partial<GSwitchProps> = {}, wires: Record<string, WireSpec> = {}) {
	const result = render(
		<GCircuit wires={wires}>
			<Grab />
			<GSwitch wire="menu" {...props}>
				Menu
			</GSwitch>
		</GCircuit>,
	);
	const input = result.container.firstElementChild;
	if (!input) throw new Error('no input');
	return { ...result, input };
}

describe('GSwitch', () => {
	it('renders a button that toggles its wire on click', () => {
		const { input } = renderSwitch();
		expect(input.outerHTML).toBe(
			'<button type="button" aria-pressed="false" data-g-power="off" data-g-edge="off">Menu</button>',
		);
		fireEvent.click(input);
		expect(circuit.measure('menu').powered).toBe(true);
		expect(input.getAttribute('aria-pressed')).toBe('true');
		expect(input.getAttribute('data-g-power')).toBe('on');
		fireEvent.click(input);
		expect(circuit.measure('menu').powered).toBe(false);
	});

	it('prerenders the starting state', () => {
		const html = renderToString(
			<GCircuit wires={{ menu: { powered: true } }}>
				<GSwitch wire="menu">Menu</GSwitch>
			</GCircuit>,
		);
		expect(html).toContain('aria-pressed="true"');
		expect(html).toContain('data-g-power="on"');
	});

	it('reports an on/off switch with aria="switch"', () => {
		const { input } = renderSwitch({ aria: 'switch' });
		expect(input.getAttribute('role')).toBe('switch');
		expect(input.getAttribute('aria-checked')).toBe('false');
		expect(input.hasAttribute('aria-pressed')).toBe(false);
		fireEvent.click(input);
		expect(input.getAttribute('aria-checked')).toBe('true');
	});

	it('connects its element to the wire as an input', () => {
		const { input, unmount } = renderSwitch({ id: 'menu-button' });
		expect(circuit.connections('menu')).toEqual([
			{ kind: 'input', label: 'menu-button', element: input },
		]);
		unmount();
		expect(circuit.connections('menu')).toEqual([]);
	});

	it('passes other props to its element', () => {
		const { input } = renderSwitch({ className: 'chip', title: 'Open the menu' });
		expect(input.className).toBe('chip');
		expect(input.getAttribute('title')).toBe('Open the menu');
	});

	describe('with a pulse trigger', () => {
		const hover = { trigger: 'mouseleave|mouseenter' };

		it('powers the wire only while held', () => {
			const { input } = renderSwitch(hover);
			fireEvent.mouseEnter(input);
			expect(circuit.measure('menu').powered).toBe(true);
			fireEvent.mouseLeave(input);
			expect(circuit.measure('menu').powered).toBe(false);
		});

		it('is one driver among others on the same wire', () => {
			const { container } = render(
				<GCircuit>
					<Grab />
					<GSwitch wire="menu" {...hover} />
					<GSwitch wire="menu" {...hover} />
				</GCircuit>,
			);
			const [first, second] = container.querySelectorAll('button');
			if (!first || !second) throw new Error('no buttons');
			fireEvent.mouseEnter(first);
			fireEvent.mouseEnter(second);
			fireEvent.mouseLeave(first);
			expect(circuit.measure('menu').powered).toBe(true);
			fireEvent.mouseLeave(second);
			expect(circuit.measure('menu').powered).toBe(false);
		});

		it('lets go when its element is removed mid-hold', () => {
			const { input, unmount } = renderSwitch(hover);
			fireEvent.mouseEnter(input);
			act(() => unmount());
			expect(circuit.measure('menu').powered).toBe(false);
		});
	});

	describe('as another element', () => {
		it('is focusable and announced as a button', () => {
			const { input } = renderSwitch({ as: 'div' });
			expect(input.tagName).toBe('DIV');
			expect(input.getAttribute('role')).toBe('button');
			expect(input.getAttribute('tabindex')).toBe('0');
			expect(input.hasAttribute('type')).toBe(false);
		});

		it('is pressed with Enter on keydown and Space on keyup', () => {
			const { input } = renderSwitch({ as: 'div' });
			fireEvent.keyDown(input, { key: 'Enter' });
			expect(circuit.measure('menu').powered).toBe(true);
			const spaceDown = fireEvent.keyDown(input, { key: ' ' });
			expect(spaceDown).toBe(false); // The page doesn't scroll.
			expect(circuit.measure('menu').powered).toBe(true);
			fireEvent.keyUp(input, { key: ' ' });
			expect(circuit.measure('menu').powered).toBe(false);
		});

		it('keeps role="switch" over role="button"', () => {
			const { input } = renderSwitch({ as: 'span', aria: 'switch' });
			expect(input.getAttribute('role')).toBe('switch');
		});
	});

	describe('with asChild', () => {
		it('gives its props to a native child as is', () => {
			const { container } = render(
				<GCircuit>
					<GSwitch wire="menu" asChild>
						<button className="chip">Menu</button>
					</GSwitch>
				</GCircuit>,
			);
			expect(container.innerHTML).toBe(
				'<button class="chip" aria-pressed="false" data-g-power="off" data-g-edge="off">Menu</button>',
			);
		});

		it('makes a non-native child pressable', () => {
			const { container } = render(
				<GCircuit>
					<Grab />
					<GSwitch wire="menu" asChild>
						<li>Menu</li>
					</GSwitch>
				</GCircuit>,
			);
			const item = container.querySelector('li');
			if (!item) throw new Error('no li');
			expect(item.getAttribute('role')).toBe('button');
			expect(item.getAttribute('tabindex')).toBe('0');
			fireEvent.keyDown(item, { key: 'Enter' });
			expect(circuit.measure('menu').powered).toBe(true);
		});
	});

	it('ignores an input marked aria-disabled', () => {
		const { input } = renderSwitch({ 'aria-disabled': true });
		fireEvent.click(input);
		expect(circuit.measure('menu').powered).toBe(false);
	});
});
