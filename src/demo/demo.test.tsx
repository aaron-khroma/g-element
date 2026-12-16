import { act } from '@testing-library/react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { GCircuit } from '../react/index.js';
import * as devices from './index.js';

const page = (
	<GCircuit>
		{Object.entries(devices).map(([name, Device]) => (
			<Device key={name} />
		))}
	</GCircuit>
);

it('prerenders every device with its starting states, and hydrates without a mismatch', async () => {
	const container = document.createElement('div');
	document.body.append(container);
	// Parsed as a browser parses a prerendered page, which moves elements nested where HTML doesn't
	// allow them.
	container.innerHTML = renderToString(page);
	expect(container.querySelectorAll('article')).toHaveLength(Object.keys(devices).length);
	const checked = container.querySelector('[role="switch"]')?.getAttribute('aria-checked');
	expect(checked).toBe('true');
	expect(container.querySelector('#pullup-section')?.textContent).toContain('one is always open');

	const mismatches: unknown[] = [];
	const root = await act(() =>
		hydrateRoot(container, page, { onRecoverableError: (error) => mismatches.push(error) }),
	);
	expect(mismatches).toEqual([]);
	act(() => root.unmount());
	container.remove();
});
