import { act, fireEvent, render, screen } from '@testing-library/react';
import { useLayoutEffect } from 'react';
import type { Circuit } from '../../core/index.js';
import { GCircuit } from '../GCircuit.js';
import { useCircuit } from '../hooks.js';
import { GSwitch, type GSwitchProps } from '../parts/switch.js';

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
const overflow = () => document.documentElement.style.overflow;

function renderMenu(props: Partial<GSwitchProps> = {}) {
	return render(
		<GCircuit>
			<Grab />
			<GSwitch wire="menu" noscroll {...props}>
				Menu
			</GSwitch>
		</GCircuit>,
	);
}

/** A stand-in for `matchMedia` whose lists all match while `matching.value` is true. */
function fakeMatchMedia() {
	const matching = { value: true };
	const lists: EventTarget[] = [];
	vi.stubGlobal('matchMedia', (query: string) => {
		const list = Object.defineProperties(new EventTarget(), {
			media: { value: query },
			matches: { get: () => matching.value },
		});
		lists.push(list);
		return list;
	});
	const change = (value: boolean) =>
		act(() => {
			matching.value = value;
			for (const list of lists) list.dispatchEvent(new Event('change'));
		});
	return change;
}

beforeEach(() => {
	vi.useFakeTimers({
		toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame'],
	});
});
afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
	document.documentElement.removeAttribute('style');
});

describe('noscroll', () => {
	it('locks the page’s scrolling while the wire is on', () => {
		renderMenu();
		expect(overflow()).toBe('');
		fireEvent.click(get('Menu'));
		expect(overflow()).toBe('hidden');
		fireEvent.click(get('Menu'));
		frame();
		expect(overflow()).toBe('');
	});

	it('puts back the page’s own overflow', () => {
		document.documentElement.style.overflow = 'clip';
		renderMenu();
		fireEvent.click(get('Menu'));
		expect(overflow()).toBe('hidden');
		fireEvent.click(get('Menu'));
		frame();
		expect(overflow()).toBe('clip');
	});

	it('unlocks however the wire turns off', () => {
		renderMenu();
		fireEvent.click(get('Menu'));
		act(() => circuit.trip('menu'));
		frame();
		expect(overflow()).toBe('');
	});

	it('stays locked until the wire has finished falling', () => {
		renderMenu();
		fireEvent.click(get('Menu'));
		frame();
		fireEvent.click(get('Menu'));
		const done = circuit.holdEdge('menu');
		frame();
		expect(circuit.measure('menu').edge).toBe('falling');
		expect(overflow()).toBe('hidden');
		act(() => done());
		expect(overflow()).toBe('');
	});

	it('unlocks when the switch unmounts with its wire on', () => {
		const { unmount } = renderMenu();
		fireEvent.click(get('Menu'));
		unmount();
		expect(overflow()).toBe('');
	});

	it('stays locked while any claimed wire is on', () => {
		render(
			<GCircuit>
				<Grab />
				<GSwitch wire="menu" noscroll>
					Menu
				</GSwitch>
				<GSwitch wire="search" noscroll>
					Search
				</GSwitch>
			</GCircuit>,
		);
		fireEvent.click(get('Menu'));
		fireEvent.click(get('Search'));
		fireEvent.click(get('Search'));
		frame();
		expect(overflow()).toBe('hidden');
		fireEvent.click(get('Menu'));
		frame();
		expect(overflow()).toBe('');
	});

	it('follows its scope as the viewport changes', () => {
		const change = fakeMatchMedia();
		renderMenu({ noscroll: 'max-md' });
		fireEvent.click(get('Menu'));
		expect(overflow()).toBe('hidden');
		change(false);
		expect(overflow()).toBe('');
		change(true);
		expect(overflow()).toBe('hidden');
	});
});
