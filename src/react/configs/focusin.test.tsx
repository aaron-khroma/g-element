import { act, fireEvent, render, screen } from '@testing-library/react';
import { useLayoutEffect, type ReactNode } from 'react';
import type { Circuit } from '../../core/index.js';
import { GCircuit } from '../GCircuit.js';
import { useCircuit } from '../hooks.js';
import { GSwitch, type GSwitchProps } from '../parts/switch.js';
import { GReceiver } from '../receiver.js';
import { focusFirst } from './focusin.js';

let circuit: Circuit;
const keep = (found: Circuit) => {
	circuit = found;
};
function Grab() {
	const found = useCircuit();
	useLayoutEffect(() => keep(found), [found]);
	return null;
}

const get = (name: string) => screen.getByRole('button', { name });
const link = (name: string) => screen.getByRole('link', { name });

/** A switch with `focusin` and a panel that's inert while off, as a menu's would be. */
function renderMenu(props: Partial<GSwitchProps> = {}, wires = {}, panel?: ReactNode) {
	return render(
		<GCircuit wires={wires}>
			<Grab />
			<GSwitch wire="menu" focusin {...props}>
				Menu
			</GSwitch>
			<GReceiver wire="menu" inert>
				{panel ?? (
					<>
						<span tabIndex={-1}>Heading</span>
						<a href="#about">About</a>
						<a href="#work">Work</a>
					</>
				)}
			</GReceiver>
		</GCircuit>,
	);
}

afterEach(() => {
	vi.useRealTimers();
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
});

describe('focusin', () => {
	it('focuses the panel’s first tab stop when the switch turns the wire on', () => {
		renderMenu();
		fireEvent.click(get('Menu'));
		expect(document.activeElement).toBe(link('About'));
	});

	it('focuses once the panel is no longer inert', () => {
		renderMenu();
		const panel = link('About').parentElement;
		const focused: (boolean | undefined)[] = [];
		link('About').addEventListener('focus', () => focused.push(panel?.hasAttribute('inert')));
		fireEvent.click(get('Menu'));
		expect(focused).toEqual([false]);
	});

	describe('a panel still hidden as it starts to show', () => {
		const frame = () => act(() => vi.advanceTimersByTime(16));
		let hidden: boolean;
		let rise: () => void;

		beforeEach(() => {
			vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] });
			// The panel's links refuse focus until it's shown, as hidden elements do.
			hidden = true;
			const focus = HTMLElement.prototype.focus;
			vi.spyOn(HTMLElement.prototype, 'focus').mockImplementation(function (
				this: HTMLElement,
				options,
			) {
				if (this.tagName === 'A' && hidden) return;
				focus.call(this, options);
			});
			renderMenu();
			fireEvent.click(get('Menu'));
			// The panel's transition holds the rising edge, as a receiver's would.
			rise = circuit.holdEdge('menu');
		});

		it('keeps trying each frame while the wire rises', () => {
			frame();
			frame();
			expect(document.activeElement).toBe(document.body);
			hidden = false;
			frame();
			expect(document.activeElement).toBe(link('About'));
		});

		it('stops once the wire has settled', () => {
			act(() => rise());
			frame();
			hidden = false;
			frame();
			expect(document.activeElement).toBe(document.body);
		});

		it('stops once the wire turns off', () => {
			act(() => circuit.power('menu', false));
			hidden = false;
			frame();
			expect(document.activeElement).toBe(document.body);
		});

		it('stops once something else has moved focus', () => {
			act(() => get('Menu').focus());
			hidden = false;
			frame();
			expect(document.activeElement).toBe(get('Menu'));
		});
	});

	it('leaves focus alone when the switch turns the wire off', () => {
		renderMenu();
		fireEvent.click(get('Menu'));
		act(() => get('Menu').focus());
		fireEvent.click(get('Menu'));
		expect(document.activeElement).toBe(get('Menu'));
	});

	it('forgets a press that turned the wire off', () => {
		renderMenu();
		fireEvent.click(get('Menu'));
		fireEvent.click(get('Menu'));
		act(() => get('Menu').focus());
		act(() => circuit.power('menu', true));
		expect(document.activeElement).toBe(get('Menu'));
	});

	it('leaves focus alone when something else turns the wire on', () => {
		renderMenu();
		act(() => circuit.power('menu', true));
		expect(document.activeElement).toBe(document.body);
	});

	it('doesn’t steal focus from a wire that starts on', () => {
		renderMenu({}, { menu: { powered: true } });
		expect(document.activeElement).toBe(document.body);
	});

	it('focuses when a held switch turns the wire on', () => {
		renderMenu({ trigger: 'mouseleave|mouseenter' });
		fireEvent.mouseEnter(get('Menu'));
		expect(document.activeElement).toBe(link('About'));
	});

	it('passes over elements that refuse focus', () => {
		renderMenu(
			{},
			{},
			<>
				<button type="button" disabled>
					Disabled
				</button>
				<a href="#work">Work</a>
			</>,
		);
		fireEvent.click(get('Menu'));
		expect(document.activeElement).toBe(link('Work'));
	});

	it('applies only where its scope matches', () => {
		vi.stubGlobal('matchMedia', (query: string) =>
			Object.assign(new EventTarget(), { media: query, matches: false }),
		);
		renderMenu({ focusin: 'max-md' });
		fireEvent.click(get('Menu'));
		expect(document.activeElement).toBe(document.body);
	});
});

describe('focusFirst', () => {
	it('tries each container in order, and reports whether anything took focus', () => {
		const empty = document.createElement('div');
		const full = document.createElement('div');
		full.innerHTML = '<input type="hidden"><div tabindex="0">Card</div>';
		document.body.append(empty, full);
		expect(focusFirst([empty])).toBe(false);
		expect(focusFirst([empty, full])).toBe(true);
		expect(document.activeElement?.textContent).toBe('Card');
		empty.remove();
		full.remove();
	});
});
