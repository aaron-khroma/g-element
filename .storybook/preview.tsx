import type { Decorator, Preview } from '@storybook/react-vite';
import { useLayoutEffect, type ReactNode } from 'react';
import '../stories/theme.css';

// The theme is an attribute on <html>, as on a site; the toolbar switch sets it.
function Themed({ theme, children }: { readonly theme: string; readonly children: ReactNode }) {
	useLayoutEffect(() => {
		document.documentElement.dataset.theme = theme;
	}, [theme]);
	return children;
}

const withTheme: Decorator = (Story, { globals }) => (
	<Themed theme={globals.theme === 'night' ? 'night' : 'day'}>
		<Story />
	</Themed>
);

const preview: Preview = {
	decorators: [withTheme],
	initialGlobals: { theme: 'day' },
	globalTypes: {
		theme: {
			description: 'Day or night theme',
			toolbar: {
				title: 'Theme',
				icon: 'contrast',
				items: [
					{ value: 'day', title: 'Day', icon: 'sun' },
					{ value: 'night', title: 'Night', icon: 'moon' },
				],
				dynamicTitle: true,
			},
		},
	},
	parameters: {
		layout: 'centered',
		backgrounds: { disable: true },
		// An accessibility violation fails the story's test.
		a11y: { test: 'error' },
	},
};

export default preview;
