import { GSwitch } from '@styleeyes/g-element';

/**
 * What the page is, and how to see its wiring. The shortcut is a switch on the overlay's wire, so
 * a tap opens the overlay too, and the switch lights while it's open.
 */
export function IntroDevice() {
	return (
		<header className="pane text-upon type-body flex h-full flex-col justify-between gap-2 p-4 text-start">
			<h2 id="circuitry-title" className="type-title">
				Circuitry
			</h2>
			<p>
				Every box is a GElement device: switches, wires, and the parts they power. Press{' '}
				<GSwitch
					wire="/g-overlay"
					className="strand strand-focus power-debug g-on:strand-on g-on:lit type-note cursor-pointer px-1.5 py-0.5 whitespace-nowrap"
				>
					<kbd>Alt + Shift + G</kbd>
				</GSwitch>{' '}
				to see the wiring.
			</p>
		</header>
	);
}
