/** Points down, and up while the button around it (a `group`) is on. */
export function Chevron() {
	return (
		<svg
			aria-hidden="true"
			viewBox="0 0 12 12"
			className="group-g-on:rotate-180 size-3 shrink-0 transition-transform duration-300 motion-reduce:transition-none"
		>
			<path d="m2 4 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" />
		</svg>
	);
}
