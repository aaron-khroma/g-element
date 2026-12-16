import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';

const src = resolve(import.meta.dirname, 'src');

export default defineConfig({
	test: {
		projects: [
			{
				resolve: {
					alias: [
						{ find: /^@styleeyes\/g-element$/, replacement: `${src}/index.ts` },
						{ find: /^@styleeyes\/g-element\/(.+)$/, replacement: `${src}/$1/index.ts` },
					],
				},
				test: {
					name: 'unit',
					globals: true,
					environment: 'jsdom',
					include: ['src/**/*.test.{ts,tsx}'],
				},
			},
			{
				// Every story, in a real browser: it renders, its `play` function passes, and axe finds
				// no violations.
				plugins: [storybookTest({ configDir: resolve(import.meta.dirname, '.storybook') })],
				test: {
					name: 'stories',
					browser: {
						enabled: true,
						headless: true,
						provider: playwright(),
						viewport: { width: 1280, height: 800 },
						instances: [
							{ browser: 'chromium', name: 'motion' },
							{
								browser: 'chromium',
								name: 'reduced-motion',
								provider: playwright({ contextOptions: { reducedMotion: 'reduce' } }),
							},
						],
					},
				},
			},
		],
	},
});
