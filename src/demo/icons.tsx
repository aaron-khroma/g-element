import type { ReactNode } from 'react';

/** Line icons: strokes one pixel wide at any size, and no fills. */
function Icon({ className, children }: { className: string; children: ReactNode }) {
	return (
		<svg aria-hidden="true" viewBox="0 0 12 12" className={`icon size-3 ${className}`}>
			{children}
		</svg>
	);
}

/** Points down, and up while the button around it (a `group`) is on. */
export function Chevron() {
	return (
		<Icon className="group-g-on:rotate-180 transition-transform duration-300 motion-reduce:transition-none">
			<path d="m1 3.5 5 5 5-5" />
		</Icon>
	);
}

/** An arrow to the previous or next of something. */
export function Arrow({ to }: { to: 'previous' | 'next' }) {
	return (
		<Icon className={to === 'previous' ? 'rotate-180' : ''}>
			<path d="M0 6h11.5M7 1.5 11.5 6 7 10.5" />
		</Icon>
	);
}
