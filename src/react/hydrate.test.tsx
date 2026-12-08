import { act } from '@testing-library/react';
import { hydrateRoot } from 'react-dom/client';
import { Suspense, type ReactNode } from 'react';
import { renderToString } from 'react-dom/server';
import { GCircuit } from './GCircuit.js';
import { GDevice } from './GDevice.js';
import { GDemux, GOutput } from './parts/demux.js';
import { GSwitch } from './parts/switch.js';
import { usePower } from './hooks.js';
import { GReceiver } from './receiver.js';

function Readout({ wire }: { wire: string }) {
	return <output>{String(usePower(wire))}</output>;
}

/**
 * Prerender `tree` and hydrate the HTML. React reports a mismatch one of two ways: text
 * mismatches are errors it recovers from (by rendering from scratch), and attribute mismatches are
 * only logged with console.error. Returns both, with the container and its prerendered HTML.
 */
async function hydrate(tree: ReactNode) {
	const container = document.createElement('div');
	container.innerHTML = renderToString(tree);
	const prerendered = container.innerHTML;

	const recovered: unknown[] = [];
	const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
	await act(async () => {
		hydrateRoot(container, tree, {
			onRecoverableError: (error) => recovered.push(error),
		});
	});
	// Read the calls before restoring, which clears them, and restore before asserting, so a
	// failure doesn't leave console.error silenced for later tests.
	const logged = errors.mock.calls;
	errors.mockRestore();
	return { container, prerendered, recovered, logged };
}

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('hydration', () => {
	it('matches the prerendered HTML, so React keeps it instead of re-rendering', async () => {
		const tree = (
			<GCircuit
				wires={{ menu: { powered: true }, tab: { powered: true, signal: 'work' } }}
				buses={{ nav: { wires: ['program', 'design'], pullup: 'program' } }}
			>
				<GReceiver wire="menu" inert />
				<GReceiver wire="design" inert />
				<GDemux wire="tagline" as="span" fallback="style" />
				<GDemux wire="tab">
					<GOutput signal="about">About</GOutput>
					<GOutput signal="work">Work</GOutput>
				</GDemux>
				<GDevice name="case-study" wires={{ gallery: { powered: true } }}>
					<Readout wire="gallery" />
				</GDevice>
			</GCircuit>
		);
		const { container, prerendered, recovered, logged } = await hydrate(tree);
		expect(recovered).toEqual([]);
		expect(logged).toEqual([]);
		expect(container.innerHTML).toBe(prerendered);
	});

	it('matches the HTML in a part hydrated after its receivers have connected', async () => {
		// React hydrates a Suspense boundary's contents after the rest of the page has committed,
		// so by then the receiver outside it is connected, though the HTML was made without it.
		const tree = (
			<GCircuit>
				<GReceiver wire="menu" id="menu-panel" />
				<Suspense>
					<GSwitch wire="menu" dismiss>
						Menu
					</GSwitch>
				</Suspense>
			</GCircuit>
		);
		const { container, recovered, logged } = await hydrate(tree);
		expect(recovered).toEqual([]);
		expect(logged).toEqual([]);
		expect(container.querySelector('button')?.getAttribute('aria-controls')).toBe('menu-panel');
	});

	it('adds what only the browser knows right after hydrating, without a mismatch', async () => {
		vi.stubGlobal('matchMedia', (query: string) =>
			Object.assign(new EventTarget(), { media: query, matches: true }),
		);
		const tree = (
			<GCircuit>
				<GSwitch wire="menu" dismiss>
					Menu
				</GSwitch>
				<GReceiver wire="menu" id="menu-panel" inert="max-md" />
			</GCircuit>
		);
		const { container, prerendered, recovered, logged } = await hydrate(tree);
		expect(recovered).toEqual([]);
		expect(logged).toEqual([]);
		expect(prerendered).not.toContain('aria-controls');
		expect(prerendered).not.toContain('inert');
		expect(container.querySelector('button')?.getAttribute('aria-controls')).toBe('menu-panel');
		expect(container.querySelector('#menu-panel')?.hasAttribute('inert')).toBe(true);
	});
});
