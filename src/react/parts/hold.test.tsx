import { act, fireEvent, render } from '@testing-library/react';
import { useLayoutEffect } from 'react';
import type { Circuit, WireSpec } from '../../core/index.js';
import { GCircuit } from '../GCircuit.js';
import { useCircuit } from '../hooks.js';
import { GReceiver } from '../receiver.js';
import { GHold, type HoldOptions } from './hold.js';
import { GSwitch } from './switch.js';

let circuit: Circuit;
const keep = (found: Circuit) => {
	circuit = found;
};
function Grab() {
	const found = useCircuit();
	useLayoutEffect(() => keep(found), [found]);
	return null;
}

interface MenuProps extends HoldOptions {
	readonly wires?: Record<string, WireSpec>;
	readonly panel?: boolean;
}

/** A hover menu: a switch that opens it, and a panel that holds it open while it's in use. */
function Menu({ wires = {}, panel = true, ...hold }: MenuProps) {
	return (
		<GCircuit wires={wires}>
			<Grab />
			<GSwitch wire="menu" trigger="mouseleave|mouseenter" releaseDelay={100}>
				Menu
			</GSwitch>
			{panel && (
				<GReceiver wire="menu" asChild>
					<GHold wire="menu" asChild {...hold}>
						<nav id="menu-panel">
							<a href="#about">About</a>
							<a href="#work">Work</a>
						</nav>
					</GHold>
				</GReceiver>
			)}
			<button type="button">Elsewhere</button>
		</GCircuit>
	);
}

function renderMenu(props: MenuProps = {}) {
	const result = render(<Menu {...props} />);
	const get = (name: string) =>
		result.getByRole(name === 'Menu' || name === 'Elsewhere' ? 'button' : 'link', { name });
	const panel = result.container.querySelector('nav');
	if (!panel) throw new Error('no panel');
	const powered = () => circuit.measure('menu').powered;
	return { ...result, get, panel, powered };
}

const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const ON = { menu: { powered: true } };

describe('useGHold', () => {
	beforeEach(() => {
		vi.useFakeTimers({
			toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame'],
		});
	});
	afterEach(() => {
		vi.useRealTimers();
	});

	it('keeps its wire on while hovered, after the switch that turned it on lets go', () => {
		const { get, panel, powered } = renderMenu();
		fireEvent.mouseEnter(get('Menu'));
		expect(powered()).toBe(true);

		// The pointer crosses to the panel within the switch's release delay.
		fireEvent.mouseLeave(get('Menu'));
		wait(50);
		fireEvent.mouseEnter(panel);
		wait(1000);
		expect(powered()).toBe(true);

		// Leaving the panel lets go after the hold's own delay.
		fireEvent.mouseLeave(panel);
		wait(299);
		expect(powered()).toBe(true);
		wait(1);
		expect(powered()).toBe(false);
	});

	it('never turns its wire on', () => {
		const { panel, powered } = renderMenu();
		fireEvent.mouseEnter(panel);
		expect(powered()).toBe(false);
		wait(1000);
		expect(powered()).toBe(false);
	});

	it('keeps holding when the pointer comes back within its delay', () => {
		const { get, panel, powered } = renderMenu({ releaseDelay: 200 });
		// Only the hold has the wire, once the switch's delay is over.
		fireEvent.mouseEnter(get('Menu'));
		fireEvent.mouseEnter(panel);
		fireEvent.mouseLeave(get('Menu'));
		wait(1000);
		fireEvent.mouseLeave(panel);
		wait(150);
		fireEvent.mouseEnter(panel);
		wait(1000);
		expect(powered()).toBe(true);
	});

	it('holds while focus is inside it, wherever the pointer goes', () => {
		const { get, panel, powered } = renderMenu();
		fireEvent.mouseEnter(get('Menu'));
		fireEvent.focusIn(get('About'));
		fireEvent.mouseLeave(get('Menu'));
		fireEvent.mouseEnter(panel);
		fireEvent.mouseLeave(panel);
		wait(1000);
		expect(powered()).toBe(true);

		// Focus moving from one link to the next stays inside.
		fireEvent.focusOut(get('About'), { relatedTarget: get('Work') });
		fireEvent.focusIn(get('Work'));
		wait(1000);
		expect(powered()).toBe(true);

		// Focus leaving the panel lets go after the delay.
		fireEvent.focusOut(get('Work'), { relatedTarget: get('Elsewhere') });
		wait(299);
		expect(powered()).toBe(true);
		wait(1);
		expect(powered()).toBe(false);
	});

	it('keeps holding as focus moves inside it, even with no release delay', () => {
		const { get, powered } = renderMenu({ releaseDelay: 0 });
		fireEvent.mouseEnter(get('Menu'));
		fireEvent.focusIn(get('About'));
		fireEvent.mouseLeave(get('Menu'));
		wait(1000);
		// Focus leaves one link just before it reaches the next, and a hold can't turn the wire back on.
		fireEvent.focusOut(get('About'), { relatedTarget: get('Work') });
		fireEvent.focusIn(get('Work'));
		expect(powered()).toBe(true);
	});

	it('stays off after a trip, while still hovered', () => {
		const { panel, powered } = renderMenu({ wires: ON });
		fireEvent.mouseEnter(panel);
		act(() => circuit.trip('menu'));
		expect(powered()).toBe(false);
		wait(1000);
		expect(powered()).toBe(false);
	});

	it('lets go at once when it’s removed', () => {
		const { get, panel, powered, rerender } = renderMenu();
		fireEvent.mouseEnter(get('Menu'));
		fireEvent.mouseEnter(panel);
		fireEvent.mouseLeave(get('Menu'));
		wait(1000);
		expect(powered()).toBe(true);
		rerender(<Menu panel={false} />);
		expect(powered()).toBe(false);
	});

	it('connects its element to the wire as an input, alongside the receiver', () => {
		const { get, panel } = renderMenu();
		expect(circuit.connections('menu')).toEqual(
			expect.arrayContaining([
				{ kind: 'input', label: 'button', element: get('Menu') },
				{ kind: 'input', label: 'menu-panel', element: panel },
				{ kind: 'receiver', label: 'menu-panel', element: panel },
			]),
		);
	});

	it('gives the receiver’s props and its own to one element when nested with asChild', () => {
		const { panel } = renderMenu({ wires: ON });
		expect(panel.getAttribute('data-g-power')).toBe('on');
	});
});

describe('GHold', () => {
	it('renders a div by default, passing on other props', () => {
		const { container } = render(
			<GCircuit>
				<GHold wire="menu" className="panel">
					Links
				</GHold>
			</GCircuit>,
		);
		expect(container.innerHTML).toBe('<div class="panel">Links</div>');
	});
});
