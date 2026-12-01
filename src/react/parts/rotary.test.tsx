import { act, fireEvent, render } from '@testing-library/react';
import { useLayoutEffect } from 'react';
import { renderToString } from 'react-dom/server';
import type { Circuit, WireSpec } from '../../core/index.js';
import { GCircuit } from '../GCircuit.js';
import { useCircuit } from '../hooks.js';
import { GReceiver } from '../receiver.js';
import { GPosition, GRotary, useGRotary, type RotaryOptions } from './rotary.js';

let circuit: Circuit;
const keep = (found: Circuit) => {
	circuit = found;
};
function Grab() {
	const found = useCircuit();
	useLayoutEffect(() => keep(found), [found]);
	return null;
}

const THEMES = ['day', 'night', 'auto'];

/** A theme switcher: previous and next buttons around a group of the positions. */
function ThemeSwitcher(options: Partial<RotaryOptions>) {
	const theme = useGRotary('theme', { ...options, positions: [...THEMES] });
	return (
		<>
			<button type="button" aria-label="Previous theme" {...theme.previousProps}>
				‹
			</button>
			<div aria-label="Theme" {...theme.groupProps}>
				{THEMES.map((position) => (
					<button key={position} type="button" {...theme.positionProps(position)}>
						{position}
					</button>
				))}
			</div>
			<button type="button" aria-label="Next theme" {...theme.nextProps}>
				›
			</button>
			<output>{theme.position ?? 'none'}</output>
		</>
	);
}

function renderSwitcher(
	options: Partial<RotaryOptions> = {},
	wires: Record<string, WireSpec> = {},
) {
	const result = render(
		<GCircuit wires={wires}>
			<Grab />
			<ThemeSwitcher {...options} />
		</GCircuit>,
	);
	const radio = (name: string) => result.getByRole('radio', { name });
	const previous = result.getByRole('button', { name: 'Previous theme' });
	const next = result.getByRole('button', { name: 'Next theme' });
	const signal = () => circuit.measure('theme').signal;
	return { ...result, radio, previous, next, signal };
}

const AUTO = { theme: { powered: true, signal: 'auto' } };

describe('useGRotary', () => {
	it('renders a radio group checked at the wire’s position', () => {
		const { radio, getByRole } = renderSwitcher({}, AUTO);
		expect(getByRole('radiogroup', { name: 'Theme' })).toBeTruthy();
		expect(radio('auto').outerHTML).toBe(
			'<button type="button" data-g-item="" tabindex="0" role="radio" aria-checked="true" data-g-power="on" data-g-edge="on">auto</button>',
		);
		expect(radio('day').getAttribute('aria-checked')).toBe('false');
		expect(radio('day').getAttribute('data-g-power')).toBe('off');
		expect(radio('day').tabIndex).toBe(-1);
		expect(getByRole('status').textContent).toBe('auto');
	});

	it('prerenders the starting position', () => {
		const html = renderToString(
			<GCircuit wires={{ theme: { powered: true, signal: 'night' } }}>
				<ThemeSwitcher />
			</GCircuit>,
		);
		expect(html).toContain('tabindex="0" role="radio" aria-checked="true" data-g-power="on"');
		expect(html).toContain('<output>night</output>');
	});

	it('goes to a position when it’s pressed', () => {
		const { radio, signal } = renderSwitcher({}, AUTO);
		fireEvent.click(radio('day'));
		expect(circuit.measure('theme')).toMatchObject({ powered: true, signal: 'day' });
		expect(radio('day').getAttribute('aria-checked')).toBe('true');
		expect(radio('auto').getAttribute('aria-checked')).toBe('false');
		// Pressing it again leaves it there: a rotary always has a position.
		fireEvent.click(radio('day'));
		expect(signal()).toBe('day');
	});

	it('goes to each position the arrow keys move focus to', () => {
		const { radio, signal } = renderSwitcher({}, AUTO);
		radio('auto').focus();
		fireEvent.keyDown(radio('auto'), { key: 'ArrowRight' });
		expect(document.activeElement).toBe(radio('day'));
		expect(signal()).toBe('day');
		expect(radio('day').tabIndex).toBe(0);
		fireEvent.keyDown(radio('day'), { key: 'ArrowUp' });
		expect(signal()).toBe('auto');
	});

	it('steps through its positions with previous and next, wrapping around', () => {
		const { previous, next, signal } = renderSwitcher({}, AUTO);
		fireEvent.click(next);
		expect(signal()).toBe('day');
		fireEvent.click(next);
		fireEvent.click(next);
		expect(signal()).toBe('auto');
		fireEvent.click(previous);
		expect(signal()).toBe('night');
	});

	it('stops at the ends when it does not wrap, disabling the step that can’t go further', () => {
		const { previous, next, signal } = renderSwitcher({ wrap: false }, AUTO);
		expect(next.getAttribute('aria-disabled')).toBe('true');
		expect(previous.hasAttribute('aria-disabled')).toBe(false);
		fireEvent.click(next);
		expect(signal()).toBe('auto');
		fireEvent.click(previous);
		fireEvent.click(previous);
		expect(signal()).toBe('day');
		expect(previous.getAttribute('aria-disabled')).toBe('true');
		expect(next.hasAttribute('aria-disabled')).toBe(false);
	});

	it('steps from where the wire is, even before the rotary re-renders', () => {
		const { next, signal } = renderSwitcher({}, { theme: { powered: true, signal: 'day' } });
		act(() => {
			next.click();
			next.click();
		});
		expect(signal()).toBe('auto');
	});

	it('doesn’t wrap around on a second quick press at the end', () => {
		const { next, signal } = renderSwitcher(
			{ wrap: false },
			{ theme: { powered: true, signal: 'night' } },
		);
		act(() => {
			next.click();
			next.click();
		});
		expect(signal()).toBe('auto');
	});

	it('starts from either end while the wire is off', () => {
		const { previous, next, radio, signal } = renderSwitcher();
		expect(radio('day').tabIndex).toBe(0);
		expect(radio('day').getAttribute('aria-checked')).toBe('false');
		fireEvent.click(next);
		expect(signal()).toBe('day');
		act(() => circuit.power('theme', false));
		fireEvent.click(previous);
		expect(signal()).toBe('auto');
	});

	it('checks no position while the wire sends a signal that isn’t one', () => {
		const { radio, getByRole, next, signal } = renderSwitcher(
			{},
			{
				theme: { powered: true, signal: 'sepia' },
			},
		);
		for (const position of THEMES) {
			expect(radio(position).getAttribute('aria-checked')).toBe('false');
		}
		expect(getByRole('status').textContent).toBe('none');
		fireEvent.click(next);
		expect(signal()).toBe('day');
	});

	it('connects its positions and steps to the wire as inputs', () => {
		const { radio, previous, next, unmount } = renderSwitcher();
		expect(circuit.connections('theme')).toEqual([
			{ kind: 'input', label: 'previous', element: previous },
			{ kind: 'input', label: 'day', element: radio('day') },
			{ kind: 'input', label: 'night', element: radio('night') },
			{ kind: 'input', label: 'auto', element: radio('auto') },
			{ kind: 'input', label: 'next', element: next },
		]);
		unmount();
		expect(circuit.connections('theme')).toEqual([]);
	});

	it('keeps its inputs attached across renders', () => {
		const { radio, signal } = renderSwitcher({}, AUTO);
		const connect = vi.spyOn(circuit, 'connect');
		// Each press re-renders the rotary, and its positions are a new array every time.
		fireEvent.click(radio('day'));
		fireEvent.click(radio('night'));
		expect(signal()).toBe('night');
		expect(connect).not.toHaveBeenCalled();
	});

	it('shows the position going out falling as the wire powers off', () => {
		const { radio } = renderSwitcher({}, AUTO);
		act(() => circuit.power('theme', false));
		expect(radio('auto').getAttribute('aria-checked')).toBe('false');
		expect(radio('auto').getAttribute('data-g-power')).toBe('off');
		expect(radio('auto').getAttribute('data-g-edge')).toBe('falling');
		expect(radio('day').getAttribute('data-g-edge')).toBe('off');
	});

	it('reports a tab list with aria="tablist"', () => {
		const { getByRole, queryAllByRole } = renderSwitcher(
			{ aria: 'tablist', orientation: 'horizontal' },
			AUTO,
		);
		const tablist = getByRole('tablist');
		expect(tablist.getAttribute('aria-orientation')).toBe('horizontal');
		expect(queryAllByRole('radio')).toEqual([]);
		const tab = getByRole('tab', { name: 'auto' });
		expect(tab.getAttribute('aria-selected')).toBe('true');
		expect(tab.hasAttribute('aria-checked')).toBe(false);
	});

	it('rejects a position it doesn’t have', () => {
		function Stray() {
			const rotary = useGRotary('theme', { positions: THEMES });
			return <button type="button" {...rotary.positionProps('sepia')} />;
		}
		const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
		expect(() =>
			render(
				<GCircuit>
					<Stray />
				</GCircuit>,
			),
		).toThrow('"sepia" isn\'t one of the rotary\'s positions.');
		spy.mockRestore();
	});
});

describe('GRotary', () => {
	it('renders a group of its positions', () => {
		const { container, getByRole } = render(
			<GCircuit wires={AUTO}>
				<Grab />
				<GRotary wire="theme" positions={THEMES} aria-label="Theme" className="modes">
					<GPosition signal="day">Day</GPosition>
					<GPosition signal="night" as="span">
						Night
					</GPosition>
					<GPosition signal="auto">Auto</GPosition>
				</GRotary>
			</GCircuit>,
		);
		const group = container.firstElementChild;
		expect(group?.tagName).toBe('DIV');
		expect(group?.className).toBe('modes');
		expect(group?.getAttribute('role')).toBe('radiogroup');
		const night = getByRole('radio', { name: 'Night' });
		expect(night.tagName).toBe('SPAN');
		fireEvent.keyDown(night, { key: ' ' });
		fireEvent.keyUp(night, { key: ' ' });
		expect(circuit.measure('theme').signal).toBe('night');
		expect(night.tabIndex).toBe(0);
	});

	it('gives its props to its child with asChild', () => {
		const { getByRole } = render(
			<GCircuit wires={AUTO}>
				<GRotary wire="theme" positions={THEMES} asChild>
					<ul aria-label="Theme">
						{THEMES.map((position) => (
							<li key={position}>
								<GPosition signal={position}>{position}</GPosition>
							</li>
						))}
					</ul>
				</GRotary>
			</GCircuit>,
		);
		const group = getByRole('radiogroup', { name: 'Theme' });
		expect(group.tagName).toBe('UL');
		const auto = getByRole('radio', { name: 'auto' });
		auto.focus();
		fireEvent.keyDown(auto, { key: 'Home' });
		expect(document.activeElement).toBe(getByRole('radio', { name: 'day' }));
	});

	it('shares a position’s element with a part around it', () => {
		const { getByRole } = render(
			<GCircuit wires={AUTO}>
				<Grab />
				<GRotary wire="theme" positions={THEMES}>
					{THEMES.map((position) => (
						<GReceiver key={position} wire={`preview-${position}`} asChild>
							<GPosition signal={position}>{position}</GPosition>
						</GReceiver>
					))}
				</GRotary>
			</GCircuit>,
		);
		const day = getByRole('radio', { name: 'day' });
		expect(circuit.connections('preview-day')).toEqual([
			{ kind: 'receiver', label: 'button', element: day },
		]);
		expect(circuit.connections('theme')).toContainEqual({
			kind: 'input',
			label: 'day',
			element: day,
		});
	});

	it('needs a GRotary around each GPosition', () => {
		const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
		expect(() =>
			render(
				<GCircuit>
					<GPosition signal="day">Day</GPosition>
				</GCircuit>,
			),
		).toThrow('<GPosition> needs a <GRotary> around it.');
		spy.mockRestore();
	});
});
