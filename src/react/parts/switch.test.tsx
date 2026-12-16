import { act, fireEvent, render } from '@testing-library/react';
import { useLayoutEffect } from 'react';
import { renderToString } from 'react-dom/server';
import type { Circuit, WireSpec } from '../../core/index.js';
import { GCircuit } from '../GCircuit.js';
import { useCircuit } from '../hooks.js';
import { GReceiver } from '../receiver.js';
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

	it('says nothing about its state with aria="none", even when it can be dismissed', () => {
		const { input } = renderSwitch({ aria: 'none', dismiss: true });
		fireEvent.click(input);
		expect(input.getAttribute('data-g-power')).toBe('on');
		expect(input.getAttributeNames().filter((name) => name.startsWith('aria-'))).toEqual([]);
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

		it('keeps its wire on for its release delay, unless held again in time', () => {
			vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
			try {
				const { input } = renderSwitch({ ...hover, releaseDelay: 100 });
				fireEvent.mouseEnter(input);
				fireEvent.mouseLeave(input);
				act(() => vi.advanceTimersByTime(99));
				expect(circuit.measure('menu').powered).toBe(true);
				act(() => vi.advanceTimersByTime(1));
				expect(circuit.measure('menu').powered).toBe(false);

				// Holding it again within the delay cancels the release.
				fireEvent.mouseEnter(input);
				fireEvent.mouseLeave(input);
				act(() => vi.advanceTimersByTime(50));
				fireEvent.mouseEnter(input);
				act(() => vi.advanceTimersByTime(1000));
				expect(circuit.measure('menu').powered).toBe(true);
			} finally {
				vi.useRealTimers();
			}
		});

		it('lets go when its element is removed mid-hold', () => {
			const { input, unmount } = renderSwitch(hover);
			fireEvent.mouseEnter(input);
			act(() => unmount());
			expect(circuit.measure('menu').powered).toBe(false);
		});
	});

	describe('with a signal', () => {
		/** Two switches with different signals on one wire, like a pair of tabs. */
		function renderTabs(props: Partial<GSwitchProps> = {}) {
			const { container } = render(
				<GCircuit>
					<Grab />
					<GSwitch wire="tagline" signal="websites" {...props} />
					<GSwitch wire="tagline" signal="brands" {...props} />
				</GCircuit>,
			);
			const [websites, brands] = container.querySelectorAll('button');
			if (!websites || !brands) throw new Error('no buttons');
			return { websites, brands };
		}

		it('sends its signal with its power, and turns off when pressed again', () => {
			const { websites } = renderTabs();
			fireEvent.click(websites);
			expect(circuit.measure('tagline')).toMatchObject({ powered: true, signal: 'websites' });
			fireEvent.click(websites);
			expect(circuit.measure('tagline').powered).toBe(false);
		});

		it('takes over a wire sending another signal, and reads pressed only while sending its own', () => {
			const { websites, brands } = renderTabs();
			fireEvent.click(websites);
			fireEvent.click(brands);
			expect(circuit.measure('tagline')).toMatchObject({ powered: true, signal: 'brands' });
			expect(websites.getAttribute('aria-pressed')).toBe('false');
			expect(websites.getAttribute('data-g-power')).toBe('off');
			expect(websites.getAttribute('data-g-edge')).toBe('off');
			expect(brands.getAttribute('aria-pressed')).toBe('true');
			expect(brands.getAttribute('data-g-power')).toBe('on');
		});

		it('prerenders pressed from the starting signal', () => {
			const html = renderToString(
				<GCircuit wires={{ theme: { powered: true, signal: 'night' } }}>
					<GSwitch wire="theme" signal="day" />
					<GSwitch wire="theme" signal="night" />
				</GCircuit>,
			);
			expect(html).toContain('<button type="button" aria-pressed="false" data-g-power="off"');
			expect(html).toContain('<button type="button" aria-pressed="true" data-g-power="on"');
		});

		it('carries its signal while held, then hands the wire back to its latch', () => {
			const { input } = renderSwitch(
				{ trigger: 'mouseleave|mouseenter', signal: 'websites' },
				{ menu: { powered: true, signal: 'style' } },
			);
			fireEvent.mouseEnter(input);
			expect(circuit.measure('menu').signal).toBe('websites');
			fireEvent.mouseLeave(input);
			expect(circuit.measure('menu')).toMatchObject({ powered: true, signal: 'style' });
		});

		it('gives way to the newest switch held', () => {
			// Two hover switches on one wire, each with its own signal.
			const { websites, brands } = renderTabs({ trigger: 'mouseleave|mouseenter' });

			// Hold both, the second one last: the newest held switch's signal is on the wire.
			fireEvent.mouseEnter(websites);
			fireEvent.mouseEnter(brands);
			expect(circuit.measure('tagline').signal).toBe('brands');

			// Letting the newest go hands the wire back to the one still held.
			fireEvent.mouseLeave(brands);
			expect(circuit.measure('tagline').signal).toBe('websites');

			// With nothing held, the wire is off. Its signal stays readable while it falls.
			fireEvent.mouseLeave(websites);
			expect(circuit.measure('tagline')).toMatchObject({
				powered: false,
				edge: 'falling',
				signal: 'websites',
			});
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
		it('shares its element with a part inside it', () => {
			const { container } = render(
				<GCircuit>
					<Grab />
					<GSwitch wire="menu" asChild>
						<GReceiver wire="header" asChild>
							<button type="button">Menu</button>
						</GReceiver>
					</GSwitch>
				</GCircuit>,
			);
			const input = container.firstElementChild;
			expect(circuit.connections('header')).toEqual([
				{ kind: 'receiver', label: 'button', element: input },
			]);
			expect(circuit.connections('menu')).toEqual([
				{ kind: 'input', label: 'button', element: input },
			]);
		});

		it('shares its element with a part around it', () => {
			const { container } = render(
				<GCircuit>
					<Grab />
					<GReceiver wire="header" asChild>
						<GSwitch wire="menu">Menu</GSwitch>
					</GReceiver>
				</GCircuit>,
			);
			const input = container.firstElementChild;
			expect(circuit.connections('header')).toEqual([
				{ kind: 'receiver', label: 'button', element: input },
			]);
			expect(circuit.connections('menu')).toEqual([
				{ kind: 'input', label: 'button', element: input },
			]);
		});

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

		it('leaves a link as it is', () => {
			const { container } = render(
				<GCircuit>
					<GSwitch wire="menu" asChild>
						<a href="#menu">Menu</a>
					</GSwitch>
				</GCircuit>,
			);
			expect(container.innerHTML).toBe(
				'<a href="#menu" aria-pressed="false" data-g-power="off" data-g-edge="off">Menu</a>',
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
