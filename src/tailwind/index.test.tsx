import { render } from '@testing-library/react';
import { compile } from 'tailwindcss';
import { GCircuit } from '../react/GCircuit.js';
import { useReceiver } from '../react/receiver.js';
import plugin from './index.js';

/** Compile utilities for some class names, with the plugin loaded as an app's CSS would load it. */
async function css(...candidates: string[]): Promise<string> {
	// Tailwind can't import modules itself here, so `loadModule` answers every `@plugin` with the
	// plugin this file imported, passing back the base folder it was given.
	const compiler = await compile('@tailwind utilities; @plugin "@styleeyes/g-element/tailwind";', {
		base: '/',
		loadModule: async (id, base) => ({ module: plugin, base, path: id }),
	});

	// Tailwind starts its output with a license comment; without it, a build with no rules is ''.
	return compiler.build(candidates).replace(/^\/\*![^]*?\*\/\s*/, '');
}

/** The selector of the one rule compiled for a class name. */
async function selectorFor(candidate: string): Promise<string> {
	// The first line that opens a rule: everything before the `{`, less the space before it.
	const match = /^(\S[^{]*?)\s*\{/m.exec(await css(candidate));

	// A class Tailwind doesn't recognize compiles to nothing.
	if (!match?.[1]) throw new Error(`No rule for ${candidate}`);

	return match[1];
}

describe('the Tailwind plugin', () => {
	it('matches the element by power and edge', async () => {
		expect(await selectorFor('g-on:block')).toBe('.g-on\\:block[data-g-power="on"]');
		expect(await selectorFor('g-off:hidden')).toBe('.g-off\\:hidden[data-g-power="off"]');
		expect(await selectorFor('g-rising:opacity-0')).toBe(
			'.g-rising\\:opacity-0[data-g-edge="rising"]',
		);
		expect(await selectorFor('g-falling:opacity-0')).toBe(
			'.g-falling\\:opacity-0[data-g-edge="falling"]',
		);
	});

	it('matches any signal, with _ for a space', async () => {
		expect(await selectorFor('g-signal-[about]:block')).toBe(
			'.g-signal-\\[about\\]\\:block[data-g-signal="about"]',
		);
		expect(await selectorFor('g-signal-[web_apps]:block')).toBe(
			'.g-signal-\\[web_apps\\]\\:block[data-g-signal="web apps"]',
		);
	});

	it('escapes quotes and backslashes in a signal', async () => {
		expect(await selectorFor(String.raw`g-signal-['say_"hi"']:block`)).toContain(
			String.raw`[data-g-signal="'say \"hi\"'"]`,
		);
		expect(await selectorFor(String.raw`g-signal-[a\b]:block`)).toContain(
			String.raw`[data-g-signal="a\\b"]`,
		);
	});

	it('composes with group, peer, in, has, and not', async () => {
		expect(await selectorFor('group-g-on:block')).toBe(
			':is(:where(.group)[data-g-power="on"] .group-g-on\\:block)',
		);
		expect(await selectorFor('peer-g-falling:block')).toBe(
			':is(:where(.peer)[data-g-edge="falling"] ~ .peer-g-falling\\:block)',
		);
		expect(await selectorFor('in-g-on:rotate-180')).toBe(
			':where([data-g-power="on"]) .in-g-on\\:rotate-180',
		);
		expect(await selectorFor('has-g-on:block')).toBe('.has-g-on\\:block:has([data-g-power="on"])');
		expect(await selectorFor('not-g-on:hidden')).toBe(
			'.not-g-on\\:hidden:not([data-g-power="on"])',
		);
	});

	it('puts edge rules after power rules, so an edge wins while it lasts', async () => {
		const output = await css('g-rising:duration-300', 'g-on:duration-150');
		expect(output.indexOf('data-g-power="on"')).toBeGreaterThan(-1);
		expect(output.indexOf('data-g-edge="rising"')).toBeGreaterThan(
			output.indexOf('data-g-power="on"'),
		);
	});

	it('leaves classes without a value or a known state alone', async () => {
		expect(await css('g-signal:block', 'g-maybe:block')).toBe('');
	});

	it.each([true, false])(
		'styles the elements around a receiver through composed variants (powered: %s)',
		async (powered) => {
			// A menu wire, on or off, with a receiver among neighbors: a parent, a child, and a
			// following sibling. The receiver is marked `group` and `peer` for those variants.
			function Header() {
				return (
					<header className="has-g-on:flex">
						<nav {...useReceiver('menu')} className="group peer not-g-on:hidden">
							<span className="group-g-on:block in-g-on:rotate-180" />
						</nav>
						<p className="peer-g-on:underline" />
					</header>
				);
			}

			const { container } = render(
				<GCircuit wires={{ menu: { powered } }}>
					<Header />
				</GCircuit>,
			);

			// Each element and one of its classes, with whether its rule applies while powered.
			const cases = [
				['header', 'has-g-on:flex', true],
				['span', 'group-g-on:block', true],
				['span', 'in-g-on:rotate-180', true],
				['p', 'peer-g-on:underline', true],
				['nav', 'not-g-on:hidden', false],
			] as const;

			// Every class matches while powered, or never, except for `not-`, which flips it.
			for (const [tag, rule, rulePowered] of cases) {
				const element = container.querySelector(tag);
				expect(element?.matches(await selectorFor(rule)), rule).toBe(
					powered ? rulePowered : !rulePowered,
				);
			}
		},
	);

	it('matches what a receiver renders', async () => {
		function Panel() {
			return <nav {...useReceiver('menu')} />;
		}
		const { container } = render(
			<GCircuit wires={{ menu: { powered: true, signal: 'web apps' } }}>
				<Panel />
			</GCircuit>,
		);
		const nav = container.querySelector('nav');
		if (!nav) throw new Error('no nav');
		const classes = [
			'g-on:block',
			'g-off:block',
			'g-signal-[web_apps]:block',
			'g-signal-[about]:block',
		];
		nav.className = classes.join(' ');

		const matches = await Promise.all(
			classes.map(async (name) => nav.matches(await selectorFor(name))),
		);
		expect(matches).toEqual([true, false, true, false]);
	});
});
