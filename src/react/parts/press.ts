/** Elements a part can render as its input. */
export type Pressable = 'button' | 'div' | 'span' | 'li' | 'summary';

/** Elements the browser already lets a keyboard focus and press. */
const NATIVE = 'button, input, select, textarea, summary, a[href]';
const NATIVE_TAGS = new Set(['button', 'input', 'select', 'textarea', 'summary']);

/**
 * What a non-native element needs to act like a button for assistive technology and the Tab key.
 * Rendered, not set later, so it's in the prerendered HTML. A link is native only with an `href`.
 */
export function pressableProps(tag: string, href?: unknown): { role?: 'button'; tabIndex?: 0 } {
	const native = NATIVE_TAGS.has(tag) || (tag === 'a' && href != null);
	return native ? {} : { role: 'button', tabIndex: 0 };
}

/**
 * Press a non-native element with the keyboard, as a button is: Enter clicks on keydown, Space on
 * keyup (and doesn't scroll the page). Native elements already do this, so they're left alone.
 * Returns a function that removes the listeners.
 */
export function activateWithKeys(element: Element): () => void {
	// Only an HTMLElement has `click()`; an SVG element, say, doesn't.
	if (element.matches(NATIVE) || !(element instanceof HTMLElement)) return () => {};

	// Space's keydown would scroll the page, so it's cancelled and the press waits for keyup.
	const keydown = (event: KeyboardEvent) => {
		if (event.key === 'Enter') element.click();
		if (event.key === ' ') event.preventDefault();
	};

	const keyup = (event: KeyboardEvent) => {
		if (event.key === ' ') element.click();
	};

	element.addEventListener('keydown', keydown);
	element.addEventListener('keyup', keyup);
	return () => {
		element.removeEventListener('keydown', keydown);
		element.removeEventListener('keyup', keyup);
	};
}
