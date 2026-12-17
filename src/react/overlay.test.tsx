import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useEffect } from 'react';
import type { Circuit } from '../core/index.js';
import { GCircuit, type GCircuitProps } from './GCircuit.js';
import { useCircuit } from './hooks.js';
import { GSwitch } from './parts/switch.js';
import { GDevice } from './GDevice.js';
import { GReceiver } from './receiver.js';

// jsdom has no layout, so give each element a box by its id.
const boxes: Record<string, [number, number, number, number]> = {
	'menu-button': [0, 0, 40, 20],
	nav: [0, 100, 200, 40],
	'theme-panel': [300, 0, 100, 100],
};

beforeEach(() => {
	vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
		this: HTMLElement,
	) {
		const [left, top, width, height] = boxes[this.id] ?? [0, 0, 0, 0];
		return { left, top, width, height } as DOMRect;
	});
});

function Page({ children, ...props }: GCircuitProps) {
	return (
		<GCircuit wires={{ theme: { powered: true, signal: 'dark' } }} {...props}>
			<GSwitch wire="menu" id="menu-button">
				Menu
			</GSwitch>
			<GReceiver wire="menu" id="nav" />
			<GReceiver wire="theme" id="theme-panel" />
			{children}
		</GCircuit>
	);
}

/** Press Alt+Shift+G as a Mac sends it: Option changes the character to ˝. */
function pressChord(target: Window | Node = window, init: KeyboardEventInit = {}) {
	return fireEvent.keyDown(target, {
		code: 'KeyG',
		key: '˝',
		altKey: true,
		shiftKey: true,
		...init,
	});
}

function overlay() {
	return document.querySelector('[data-g-overlay]');
}

function wire(wirePath: string) {
	return document.querySelector(`[data-g-overlay] [data-wire="${wirePath}"]`);
}

describe('the overlay', () => {
	it('opens with the chord, drawing each wire through its elements, and closes with it again', async () => {
		render(<Page />);
		expect(overlay()).toBeNull();

		pressChord();
		await waitFor(() => expect(wire('menu')).not.toBeNull());

		// The button's center, then the nav's, each in the middle of its pixel.
		expect(wire('menu')?.querySelector('polyline')?.getAttribute('points')).toBe(
			'20.5,10.5 100.5,120.5',
		);
		expect(wire('menu')?.getAttribute('data-powered')).toBe('off');
		expect(wire('theme')?.getAttribute('data-powered')).toBe('on');
		expect(wire('theme')?.textContent).toBe('theme: dark');
		expect(overlay()?.getAttribute('aria-hidden')).toBe('true');

		pressChord();
		expect(overlay()).toBeNull();
	});

	it('redraws when a wire changes', async () => {
		render(<Page />);
		pressChord();
		await waitFor(() => expect(wire('menu')).not.toBeNull());

		fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
		await waitFor(() => expect(wire('menu')?.getAttribute('data-powered')).toBe('on'));
	});

	it('shows a connection without an element as a chip', async () => {
		const found: Circuit[] = [];
		function Grab() {
			const circuit = useCircuit();
			useEffect(() => void found.push(circuit), [circuit]);
			return null;
		}
		render(
			<Page>
				<Grab />
			</Page>,
		);
		pressChord();
		await waitFor(() => expect(wire('menu')).not.toBeNull());

		act(() => void found[0]?.connect('menu', { kind: 'part', label: 'timer' }));
		await waitFor(() => expect(wire('menu')?.querySelector('[data-chip="timer"]')).not.toBeNull());
	});

	it('opens and closes with any switch on the /g-overlay wire, sharing its state with the chord', async () => {
		render(
			<Page>
				<GDevice name="intro">
					<GSwitch wire="/g-overlay">Show the wiring</GSwitch>
				</GDevice>
			</Page>,
		);
		const button = screen.getByRole('button', { name: 'Show the wiring' });

		fireEvent.click(button);
		await waitFor(() => expect(wire('menu')).not.toBeNull());
		expect(button.getAttribute('aria-pressed')).toBe('true');

		// The overlay's own wire is drawn too, through the switch, with the overlay as a chip.
		expect(wire('g-overlay')?.querySelector('[data-chip="GOverlay"]')).not.toBeNull();

		pressChord();
		expect(overlay()).toBeNull();
		expect(button.getAttribute('aria-pressed')).toBe('false');

		pressChord();
		await waitFor(() => expect(overlay()).not.toBeNull());
		expect(button.getAttribute('aria-pressed')).toBe('true');
	});

	it('takes another wire', async () => {
		render(
			<Page overlay={{ wire: 'debug' }}>
				<GSwitch wire="g-overlay">Unrelated</GSwitch>
				<GSwitch wire="debug">Debug</GSwitch>
			</Page>,
		);
		fireEvent.click(screen.getByRole('button', { name: 'Unrelated' }));
		await act(() => Promise.resolve());
		expect(overlay()).toBeNull();

		fireEvent.click(screen.getByRole('button', { name: 'Debug' }));
		await waitFor(() => expect(overlay()).not.toBeNull());
	});

	it('takes another chord, and needs exactly its keys', async () => {
		render(<Page overlay={{ chord: 'Ctrl+Alt+F2' }} />);
		pressChord();
		pressChord(window, { code: 'F2', ctrlKey: true, altKey: true });
		await act(() => Promise.resolve());
		expect(overlay()).toBeNull();

		pressChord(window, { code: 'F2', ctrlKey: true, altKey: true, shiftKey: false });
		await waitFor(() => expect(overlay()).not.toBeNull());
	});

	it('leaves the chord to the page when the page claims it first', async () => {
		render(<Page />);
		const claim = (event: Event) => event.preventDefault();
		document.addEventListener('keydown', claim);
		pressChord(document.body);
		document.removeEventListener('keydown', claim);
		await act(() => Promise.resolve());
		expect(overlay()).toBeNull();

		// A press the page didn't claim is kept from typing a character in a focused field.
		expect(pressChord(document.body)).toBe(false);
	});

	it('ignores the key repeating while held', async () => {
		render(<Page />);
		pressChord();
		pressChord(window, { repeat: true });
		await waitFor(() => expect(overlay()).not.toBeNull());
	});

	it('listens for nothing when turned off', async () => {
		const listen = vi.spyOn(window, 'addEventListener');
		render(<Page overlay={false} />);
		expect(listen.mock.calls.some(([type]) => type === 'keydown')).toBe(false);
		pressChord();
		await act(() => Promise.resolve());
		expect(overlay()).toBeNull();
	});

	it('throws where the circuit renders when the chord can’t be read', () => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		expect(() => render(<Page overlay={{ chord: 'Alt+Shift' }} />)).toThrow('has no key');
	});
});
