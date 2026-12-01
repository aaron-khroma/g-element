import { act, render } from '@testing-library/react';
import { useLayoutEffect, type ReactNode } from 'react';
import { renderToString } from 'react-dom/server';
import type { Circuit, WireSpec } from '../../core/index.js';
import { GCircuit } from '../GCircuit.js';
import { useCircuit } from '../hooks.js';
import { SETTLE_GRACE_MS } from '../settle.js';
import { GDemux, GOutput, type GDemuxProps } from './demux.js';

let circuit: Circuit;
const keep = (found: Circuit) => {
	circuit = found;
};
function Grab() {
	const found = useCircuit();
	useLayoutEffect(() => keep(found), [found]);
	return null;
}

const SHOWING = { tagline: { powered: true, signal: 'websites' } };

function Board({
	wires = {},
	children,
}: {
	wires?: Record<string, WireSpec>;
	children: ReactNode;
}) {
	return (
		<GCircuit wires={wires}>
			<Grab />
			{children}
		</GCircuit>
	);
}

function renderDemux(props: Partial<GDemuxProps> = {}, wires: Record<string, WireSpec> = SHOWING) {
	const result = render(
		<Board wires={wires}>
			<GDemux wire="tagline" {...props} />
		</Board>,
	);
	const box = result.container.querySelector('[data-g-power]');
	if (!(box instanceof HTMLElement)) throw new Error('no box');
	/** The box's outputs, as `text: edge`. */
	const outputs = () =>
		[...box.children].map(
			(output) => `${output.textContent}: ${output.getAttribute('data-g-edge')}`,
		);
	const output = (text: string) => [...box.children].find((child) => child.textContent === text);
	return { ...result, box, outputs, output };
}

const send = (signal: string) => act(() => circuit.power('tagline', true, { signal }));
const frame = () => act(() => vi.advanceTimersByTime(16));
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

/** Give every element the same computed transition, or only the elements `moves` picks. */
function stubTransition(duration: string, moves: (element: Element) => boolean = () => true) {
	vi.spyOn(window, 'getComputedStyle').mockImplementation(
		(element) =>
			({
				getPropertyValue: (name: string) =>
					moves(element)
						? ({ 'transition-property': 'opacity', 'transition-duration': duration }[name] ?? '')
						: '',
			}) as CSSStyleDeclaration,
	);
}

describe('GDemux', () => {
	beforeEach(() => {
		vi.useFakeTimers({
			toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame'],
		});
	});
	afterEach(() => {
		vi.useRealTimers();
		vi.restoreAllMocks();
		vi.unstubAllGlobals();
	});

	it('shows the signal’s text by default, as an output that’s on', () => {
		const { box, outputs } = renderDemux({ fallback: 'style' });
		expect(outputs()).toEqual(['websites: on']);
		expect(box.firstElementChild?.outerHTML).toBe(
			'<span data-g-signal="websites" data-g-power="on" data-g-edge="on">websites</span>',
		);
	});

	it('shows its fallback while the wire is off', () => {
		const { outputs } = renderDemux({ fallback: 'style' }, {});
		expect(outputs()).toEqual(['style: on']);
	});

	it('is a receiver of its wire', () => {
		const { box } = renderDemux();
		expect(box.tagName).toBe('DIV');
		expect(box.getAttribute('data-g-signal')).toBe('websites');
		expect(circuit.connections('tagline')).toEqual([
			{ kind: 'receiver', label: 'div', element: box },
		]);
	});

	it('prerenders its starting output, on', () => {
		const html = renderToString(
			<GCircuit wires={{ tagline: { powered: false } }}>
				<GDemux wire="tagline" as="span" fallback="style" />
			</GCircuit>,
		);
		expect(html).toBe(
			'<span data-g-power="off" data-g-edge="off"><span data-g-power="on" data-g-edge="on">style</span></span>',
		);
	});

	it('swaps outputs at once when nothing moves, through a frame off for the incoming one', () => {
		const { outputs } = renderDemux({ fallback: 'style' });
		send('apps');
		// The new output mounts off for a frame; the old one has nothing to animate, so it's gone.
		expect(outputs()).toEqual(['apps: off']);
		frame();
		expect(outputs()).toEqual(['apps: on']);
	});

	it('cross-fades: the old output falls while the new one rises', () => {
		stubTransition('300ms');
		const { output, outputs } = renderDemux({ fallback: 'style' });
		send('apps');
		expect(outputs()).toEqual(['websites: falling', 'apps: off']);
		// The outgoing output can't be focused while it fades.
		expect(output('websites')?.hasAttribute('inert')).toBe(true);
		frame();
		expect(outputs()).toEqual(['websites: falling', 'apps: rising']);
		expect(output('apps')?.getAttribute('data-g-power')).toBe('on');

		act(() => {
			output('websites')?.dispatchEvent(new Event('transitionend'));
		});
		wait(300 + SETTLE_GRACE_MS);
		expect(outputs()).toEqual(['apps: on']);
	});

	it('settles an output when its own transition ends', () => {
		stubTransition('300ms');
		const { output, outputs } = renderDemux();
		send('apps');
		frame();
		const ended = Object.assign(new Event('transitionend'), { propertyName: 'opacity' });
		act(() => {
			output('websites')?.dispatchEvent(ended);
		});
		expect(outputs()).toEqual(['apps: rising']);
	});

	it('rises the outgoing output again when its signal comes back mid-fall', () => {
		stubTransition('300ms');
		const { output, outputs } = renderDemux();
		const websites = output('websites');
		send('apps');
		frame();
		send('websites');
		expect(outputs()).toEqual(['websites: rising', 'apps: falling']);
		// The same element, reversing from wherever its transition had got to.
		expect(output('websites')).toBe(websites);
	});

	it('drops an incoming output that’s replaced before it rises', () => {
		const { outputs } = renderDemux();
		send('apps');
		send('stores');
		expect(outputs()).toEqual(['stores: off']);
	});

	it('falls to its fallback when the wire turns off, holding the wire’s edge', () => {
		// Only the outputs move, so it's theirs that hold the edge, not the box's.
		stubTransition(
			'300ms',
			(element) => element.parentElement?.hasAttribute('data-g-edge') === true,
		);
		const { outputs } = renderDemux({ fallback: 'style' });
		act(() => circuit.power('tagline', false));
		expect(outputs()).toEqual(['style: off', 'websites: falling']);
		frame();
		expect(outputs()).toEqual(['style: rising', 'websites: falling']);
		// The wire stays falling while its outgoing output moves, as it would for a receiver.
		expect(circuit.measure('tagline').edge).toBe('falling');
		wait(300 + SETTLE_GRACE_MS);
		expect(outputs()).toEqual(['style: on']);
		expect(circuit.measure('tagline').edge).toBe('off');
	});

	it('renders each output’s content with a function of the signal', () => {
		stubTransition('300ms');
		const { outputs } = renderDemux({ children: (signal) => `for ${signal}` });
		send('apps');
		frame();
		// The outgoing output keeps the content for its own signal.
		expect(outputs()).toEqual(['for websites: falling', 'for apps: rising']);
	});

	it('powers the GOutput matching the signal, and one without a signal whenever the wire is', () => {
		const { container } = render(
			<Board wires={SHOWING}>
				<GDemux wire="tagline">
					<GOutput signal="websites">Sites</GOutput>
					<GOutput signal="apps">Apps</GOutput>
					<GOutput className="note">Always</GOutput>
				</GDemux>
			</Board>,
		);
		expect(container.innerHTML).toBe(
			'<div data-g-power="on" data-g-edge="on" data-g-signal="websites">' +
				'<div data-g-signal="websites" data-g-power="on" data-g-edge="on">Sites</div>' +
				'<div class="note" data-g-power="on" data-g-edge="on">Always</div></div>',
		);
		send('apps');
		frame();
		expect(container.textContent).toBe('AppsAlways');
		act(() => circuit.power('tagline', false));
		expect(container.textContent).toBe('');
	});

	it('requires a GDemux around a GOutput', () => {
		vi.spyOn(console, 'error').mockImplementation(() => undefined);
		expect(() => render(<GOutput>Lost</GOutput>)).toThrow('inside a <GDemux>');
	});

	describe('fit', () => {
		/** Give each element a layout size from its text: 10px tall per word, 8px wide per letter. */
		function stubSizes() {
			const words = (element: HTMLElement) => (element.textContent ?? '').split(' ').length;
			vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (
				this: HTMLElement,
			) {
				return words(this) * 10;
			});
			vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (
				this: HTMLElement,
			) {
				return (this.textContent ?? '').length * 8;
			});
		}

		it('sizes the box to its powered output', () => {
			stubSizes();
			const { box } = renderDemux({ fit: 'both' });
			expect(box.style.getPropertyValue('--g-fit-height')).toBe('10px');
			expect(box.style.getPropertyValue('--g-fit-width')).toBe('64px');
		});

		it('sizes to the incoming output as it mounts, not the outgoing one', () => {
			stubSizes();
			stubTransition('300ms');
			const { box } = renderDemux({ fit: 'height', children: (signal) => `${signal} `.repeat(3) });
			expect(box.style.getPropertyValue('--g-fit-height')).toBe('40px');
			send('apps');
			// 'apps apps apps ' is four words to this stub, as before; a shorter one shows the change.
			act(() => circuit.power('tagline', true, { signal: 'x' }));
			expect(box.style.getPropertyValue('--g-fit-height')).toBe('40px');
			expect(box.style.getPropertyValue('--g-fit-width')).toBe('');
		});

		it('sizes to 0 when nothing is powered', () => {
			stubSizes();
			const { box } = renderDemux({ fit: 'height' }, {});
			expect(box.style.getPropertyValue('--g-fit-height')).toBe('0px');
			act(() => circuit.power('tagline', true, { signal: 'apps' }));
			expect(box.style.getPropertyValue('--g-fit-height')).toBe('10px');
			act(() => circuit.power('tagline', false));
			expect(box.style.getPropertyValue('--g-fit-height')).toBe('0px');
		});

		it('re-fits when an output’s size changes', () => {
			// jsdom has no ResizeObserver, so stand one in that records what it's given: the
			// callback to call on a resize, and the elements it's asked to watch.
			const callbacks: ResizeObserverCallback[] = [];
			const observed: Element[] = [];
			vi.stubGlobal(
				'ResizeObserver',
				class {
					constructor(onResize: ResizeObserverCallback) {
						callbacks.push(onResize);
					}
					observe(element: Element) {
						observed.push(element);
					}
					unobserve() {}
					disconnect() {}
				},
			);

			// jsdom lays nothing out, so every offsetHeight is 0. Read it from a variable instead,
			// which the test can change as if the content had grown.
			let height = 10;
			vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(() => height);

			// The powered output is watched, and the box fits it.
			const { box, output } = renderDemux({ fit: 'height' });
			expect(observed).toEqual([output('websites')]);
			expect(box.style.getPropertyValue('--g-fit-height')).toBe('10px');

			// The content grows, and the browser would report it: call the callback as it would.
			height = 30;
			act(() => callbacks.forEach((onResize) => onResize([], {} as ResizeObserver)));
			expect(box.style.getPropertyValue('--g-fit-height')).toBe('30px');
		});
	});
});
