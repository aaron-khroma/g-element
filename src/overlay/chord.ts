/** A key chord: the modifiers that must be held, and the physical key pressed with them. */
export interface Chord {
	readonly alt: boolean;
	readonly ctrl: boolean;
	readonly meta: boolean;
	readonly shift: boolean;
	/** A `KeyboardEvent.code`, such as `KeyG`. */
	readonly code: string;
}

const MODIFIERS: Readonly<Record<string, keyof Omit<Chord, 'code'>>> = {
	alt: 'alt',
	option: 'alt',
	ctrl: 'ctrl',
	control: 'ctrl',
	meta: 'meta',
	cmd: 'meta',
	command: 'meta',
	shift: 'shift',
};

/**
 * Parse a chord like `Alt+Shift+G`: modifiers in any order and case, then one key. A letter or
 * digit becomes its physical key (`KeyG`, `Digit1`); anything longer is taken as a
 * `KeyboardEvent.code` already (`F2`, `Backquote`).
 */
export function parseChord(text: string): Chord {
	const chord = { alt: false, ctrl: false, meta: false, shift: false, code: '' };

	for (const part of text.split('+').map((piece) => piece.trim())) {
		const modifier = MODIFIERS[part.toLowerCase()];
		if (modifier !== undefined) chord[modifier] = true;
		else if (chord.code !== '' || part === '') throw new Error(`Can't read the chord "${text}".`);
		else if (/^[a-z]$/i.test(part)) chord.code = `Key${part.toUpperCase()}`;
		else if (/^\d$/.test(part)) chord.code = `Digit${part}`;
		else chord.code = part;
	}

	if (chord.code === '') throw new Error(`The chord "${text}" has no key.`);
	return chord;
}

/**
 * Whether a key event is the chord. It compares the physical key, not the character typed:
 * holding Alt (Option) on macOS changes `event.key`, so Alt+Shift+G arrives as `˝`. Every
 * modifier must match, so Ctrl+Alt+Shift+G is a different chord.
 */
export function matchesChord(chord: Chord, event: KeyboardEvent): boolean {
	return (
		event.code === chord.code &&
		event.altKey === chord.alt &&
		event.ctrlKey === chord.ctrl &&
		event.metaKey === chord.meta &&
		event.shiftKey === chord.shift
	);
}
