import type { StorybookConfig } from '@storybook/react-vite';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'node:path';

const src = resolve(import.meta.dirname, '../src');

const config: StorybookConfig = {
	framework: '@storybook/react-vite',
	stories: ['../stories/**/*.stories.tsx'],
	addons: ['@storybook/addon-docs', '@storybook/addon-a11y', '@storybook/addon-vitest'],
	core: { disableTelemetry: true },
	viteFinal: (vite) => ({
		...vite,
		plugins: [...(vite.plugins ?? []), tailwindcss()],
		resolve: {
			...vite.resolve,
			// Stories import the package by name, as an app does, and get the source.
			alias: [
				{ find: /^@styleeyes\/g-element$/, replacement: `${src}/index.ts` },
				{ find: /^@styleeyes\/g-element\/(.+)$/, replacement: `${src}/$1/index.ts` },
			],
		},
	}),
};

export default config;
