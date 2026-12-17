import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { GCircuit } from './GCircuit.js';
import { GSwitch } from './parts/switch.js';

// Records when the overlay's module is first imported. Once the test is holding it, the import
// waits until the test lets it finish.
const loading = vi.hoisted(() => {
	let finish = () => {};
	const finished = new Promise<void>((resolve) => (finish = resolve));
	return { started: false, holding: false, finished, finish };
});

vi.mock('../overlay/GOverlay.js', async (importOriginal) => {
	loading.started = true;
	if (loading.holding) await loading.finished;
	return importOriginal();
});

it('loads the overlay’s code the first time it opens, while the page keeps working', async () => {
	const errors = vi.spyOn(console, 'error');
	render(
		<GCircuit>
			<GSwitch wire="menu">Menu</GSwitch>
		</GCircuit>,
	);
	expect(loading.started).toBe(false);

	loading.holding = true;
	fireEvent.keyDown(window, { code: 'KeyG', altKey: true, shiftKey: true });
	await waitFor(() => expect(loading.started).toBe(true));
	expect(screen.getByRole('button', { name: 'Menu' })).toBeTruthy();
	expect(document.querySelector('[data-g-overlay]')).toBeNull();

	// The page keeps working while it waits.
	fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
	expect(screen.getByRole('button', { name: 'Menu' }).getAttribute('aria-pressed')).toBe('true');

	loading.finish();
	await waitFor(() => expect(document.querySelector('[data-g-overlay]')).not.toBeNull());
	expect(screen.getByRole('button', { name: 'Menu' })).toBeTruthy();
	expect(errors).not.toHaveBeenCalled();
});
