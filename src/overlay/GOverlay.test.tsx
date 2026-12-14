import { render, waitFor } from '@testing-library/react';
import { GCircuit } from '../react/GCircuit.js';
import { GReceiver } from '../react/receiver.js';
import { GOverlay } from './GOverlay.js';

beforeEach(() => {
	// jsdom has no layout, so give the receiver a box.
	vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
		left: 10,
		top: 20,
		width: 100,
		height: 40,
	} as DOMRect);
});

function overlay() {
	return document.querySelector<SVGSVGElement>('[data-g-overlay]');
}

describe('GOverlay', () => {
	it('draws over the viewport from the end of the body, letting clicks through', async () => {
		const { container } = render(
			<GCircuit overlay={false}>
				<GReceiver wire="menu" id="nav" />
				<GOverlay />
			</GCircuit>,
		);

		// Outside the app's own elements, though it's rendered by a component inside them.
		expect(overlay()?.parentElement).toBe(document.body);
		expect(container.contains(overlay())).toBe(false);
		expect(overlay()?.style.position).toBe('fixed');
		expect(overlay()?.style.pointerEvents).toBe('none');
		expect(overlay()?.getAttribute('aria-hidden')).toBe('true');

		// Chips are sized for this font, so their labels only fit while it applies.
		expect(overlay()?.style.fontSize).toBe('11px');

		// One drawing per wire, measured on the next frame.
		await waitFor(() => expect(overlay()?.querySelector('[data-wire="menu"]')).not.toBeNull());
	});
});
