import { matchesChord, parseChord } from './chord.js';

function press(init: KeyboardEventInit) {
	return new KeyboardEvent('keydown', init);
}

describe('key chords', () => {
	it('reads modifiers in any order and case, and a letter or digit as its physical key', () => {
		expect(parseChord('Alt+Shift+G')).toEqual({
			alt: true,
			ctrl: false,
			meta: false,
			shift: true,
			code: 'KeyG',
		});
		expect(parseChord('shift + CMD + 1')).toMatchObject({
			meta: true,
			shift: true,
			code: 'Digit1',
		});
		expect(parseChord('Control+Option+F2')).toMatchObject({ ctrl: true, alt: true, code: 'F2' });
	});

	it('rejects a chord with no key, or with two', () => {
		expect(() => parseChord('Alt+Shift')).toThrow('has no key');
		expect(() => parseChord('Alt+G+H')).toThrow("Can't read");
		expect(() => parseChord('Alt++G')).toThrow("Can't read");
	});

	it('matches the physical key, whatever character the modifiers make', () => {
		// On macOS, Option+Shift+G types ˝.
		const chord = parseChord('Alt+Shift+G');
		expect(
			matchesChord(chord, press({ code: 'KeyG', key: '˝', altKey: true, shiftKey: true })),
		).toBe(true);
	});

	it('needs exactly the chord’s modifiers', () => {
		const chord = parseChord('Alt+Shift+G');
		expect(matchesChord(chord, press({ code: 'KeyG', altKey: true }))).toBe(false);
		expect(
			matchesChord(chord, press({ code: 'KeyG', altKey: true, shiftKey: true, ctrlKey: true })),
		).toBe(false);
		expect(matchesChord(chord, press({ code: 'KeyH', altKey: true, shiftKey: true }))).toBe(false);
	});
});
