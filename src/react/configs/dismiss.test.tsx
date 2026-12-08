import { act, fireEvent, render, screen } from '@testing-library/react';
import { useLayoutEffect, useState, type ReactNode } from 'react';
import { renderToString } from 'react-dom/server';
import type { Circuit } from '../../core/index.js';
import { GCircuit } from '../GCircuit.js';
import { useCircuit } from '../hooks.js';
import { GSwitch, type GSwitchProps } from '../parts/switch.js';
import { GReceiver } from '../receiver.js';

let circuit: Circuit;
const keep = (found: Circuit) => {
	circuit = found;
};
function Grab() {
	const found = useCircuit();
	useLayoutEffect(() => keep(found), [found]);
	return null;
}

const frame = () => act(() => vi.advanceTimersByTime(16));
const get = (name: string) => screen.getByRole('button', { name });
const link = (name: string) => screen.getByRole('link', { name });
const focus = (element: HTMLElement) => act(() => element.focus());
const powered = (wire: string) => circuit.measure(wire).powered;

/** A menu button, its panel of links, and a button outside both. */
function renderMenu(props: Partial<GSwitchProps> = {}, extra?: ReactNode, after?: ReactNode) {
	return render(
		<GCircuit>
			<Grab />
			<GSwitch wire="menu" dismiss {...props}>
				Menu
			</GSwitch>
			<GReceiver wire="menu" id="menu-panel">
				<a href="#about">About</a>
				<a href="#work">Work</a>
				{extra}
			</GReceiver>
			{after}
			<button type="button">Outside</button>
		</GCircuit>,
	);
}

beforeEach(() => {
	vi.useFakeTimers({
		toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame'],
	});
});
afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
});

describe('dismiss', () => {
	it('expands its receivers, pointing aria-controls at those with ids once hydrated', () => {
		renderMenu({}, undefined, <GReceiver wire="menu" />);
		expect(get('Menu').getAttribute('aria-expanded')).toBe('false');
		expect(get('Menu').getAttribute('aria-controls')).toBe('menu-panel');
		expect(get('Menu').hasAttribute('aria-pressed')).toBe(false);
		fireEvent.click(get('Menu'));
		expect(get('Menu').getAttribute('aria-expanded')).toBe('true');
	});

	it('names its receivers in page order, whenever they connect, and not its own input', () => {
		const tree = (first: boolean) => (
			<GCircuit>
				<GSwitch wire="menu" dismiss id="menu-button">
					Menu
				</GSwitch>
				{first && <GReceiver wire="menu" id="first" />}
				<GReceiver wire="menu" id="second" />
			</GCircuit>
		);
		const { rerender } = render(tree(false));
		expect(get('Menu').getAttribute('aria-controls')).toBe('second');
		// The first panel connects last, but comes first in the page.
		rerender(tree(true));
		expect(get('Menu').getAttribute('aria-controls')).toBe('first second');
	});

	it('hears a receiver connecting later, though nothing else re-renders it', () => {
		// Only this component re-renders when the panel appears, so the switch must hear the
		// connection from the registry.
		function LatePanel() {
			const [shown, setShown] = useState(false);
			return shown ? (
				<GReceiver wire="menu" id="late-panel" />
			) : (
				<button type="button" onClick={() => setShown(true)}>
					Show panel
				</button>
			);
		}
		render(
			<GCircuit>
				<GSwitch wire="menu" dismiss>
					Menu
				</GSwitch>
				<LatePanel />
			</GCircuit>,
		);
		expect(get('Menu').hasAttribute('aria-controls')).toBe(false);
		fireEvent.click(get('Show panel'));
		expect(get('Menu').getAttribute('aria-controls')).toBe('late-panel');
	});

	it('prerenders aria-expanded, and leaves aria-controls for the browser', () => {
		const html = renderToString(
			<GCircuit wires={{ menu: { powered: true } }}>
				<GSwitch wire="menu" dismiss>
					Menu
				</GSwitch>
				<GReceiver wire="menu" id="menu-panel" />
			</GCircuit>,
		);
		expect(html).toContain('aria-expanded="true"');
		expect(html).not.toContain('aria-controls');
	});

	it('closes on Escape in the panel, and refocuses the switch', () => {
		renderMenu();
		fireEvent.click(get('Menu'));
		focus(link('Work'));
		const handled = !fireEvent.keyDown(link('Work'), { key: 'Escape' });
		expect(handled).toBe(true);
		expect(powered('menu')).toBe(false);
		expect(document.activeElement).toBe(get('Menu'));
	});

	it('closes on Escape on the switch itself', () => {
		renderMenu();
		fireEvent.click(get('Menu'));
		fireEvent.keyDown(get('Menu'), { key: 'Escape' });
		expect(powered('menu')).toBe(false);
	});

	it('leaves Escape alone while the wire is off, and other keys always', () => {
		renderMenu();
		expect(fireEvent.keyDown(get('Menu'), { key: 'Escape' })).toBe(true);
		fireEvent.click(get('Menu'));
		fireEvent.keyDown(link('About'), { key: 'Enter' });
		expect(powered('menu')).toBe(true);
	});

	it('closes when focus leaves the switch and the panel, a frame later', () => {
		renderMenu();
		fireEvent.click(get('Menu'));
		focus(link('Work'));
		focus(get('Outside'));
		expect(powered('menu')).toBe(true);
		frame();
		expect(powered('menu')).toBe(false);
		// Closed without taking focus back.
		expect(document.activeElement).toBe(get('Outside'));
	});

	it('stays open while focus moves between the panel and its switch', () => {
		renderMenu();
		fireEvent.click(get('Menu'));
		focus(link('About'));
		focus(link('Work'));
		frame();
		focus(get('Menu'));
		frame();
		expect(powered('menu')).toBe(true);
	});

	it('waits out a press on the switch, which leaves the decision to the click', () => {
		renderMenu();
		fireEvent.click(get('Menu'));
		focus(link('About'));
		// Safari and Firefox don't focus a clicked button: pressing it sends focus to the body.
		fireEvent.pointerDown(get('Menu'));
		act(() => link('About').blur());
		frame();
		expect(powered('menu')).toBe(true);
		fireEvent.pointerUp(get('Menu'));
		fireEvent.click(get('Menu'));
		frame();
		expect(powered('menu')).toBe(false);
	});

	it('applies only where its scope matches', () => {
		vi.stubGlobal('matchMedia', (query: string) =>
			Object.assign(new EventTarget(), { media: query, matches: false }),
		);
		renderMenu({ dismiss: 'max-md' });
		fireEvent.click(get('Menu'));
		fireEvent.keyDown(get('Menu'), { key: 'Escape' });
		focus(get('Outside'));
		frame();
		expect(powered('menu')).toBe(true);
	});

	describe('nested', () => {
		/** A submenu, its switch and panel inside the menu's panel. */
		const submenu = (
			<>
				<GSwitch wire="submenu" dismiss>
					More
				</GSwitch>
				<GReceiver wire="submenu">
					<a href="#contact">Contact</a>
				</GReceiver>
			</>
		);

		it('closes only the innermost open panel on Escape', () => {
			renderMenu({}, submenu);
			fireEvent.click(get('Menu'));
			fireEvent.click(get('More'));
			focus(link('Contact'));
			fireEvent.keyDown(link('Contact'), { key: 'Escape' });
			expect(powered('submenu')).toBe(false);
			expect(powered('menu')).toBe(true);
			expect(document.activeElement).toBe(get('More'));
			fireEvent.keyDown(get('More'), { key: 'Escape' });
			expect(powered('menu')).toBe(false);
		});

		it('closes every open panel when focus leaves them all', () => {
			renderMenu({}, submenu);
			fireEvent.click(get('Menu'));
			fireEvent.click(get('More'));
			focus(link('Contact'));
			focus(get('Outside'));
			frame();
			expect(powered('submenu')).toBe(false);
			expect(powered('menu')).toBe(false);
		});

		it('keeps the menu open when a submenu closed some other way lets go of focus', () => {
			renderMenu({}, submenu);
			fireEvent.click(get('Menu'));
			fireEvent.click(get('More'));
			focus(link('Contact'));
			// Closed by app code; then its hiding styles take focus from the link.
			act(() => circuit.power('submenu', false));
			act(() => link('Contact').blur());
			frame();
			expect(powered('menu')).toBe(true);
		});

		it('closes the menu when focus leaves it from a closed submenu’s switch', () => {
			renderMenu({}, submenu);
			fireEvent.click(get('Menu'));
			focus(get('More'));
			focus(get('Outside'));
			frame();
			expect(powered('menu')).toBe(false);
		});
	});
});
