/** What the page is, and how to see its wiring. It has no wires, so it isn't a circuit device. */
export function IntroDevice() {
	return (
		<header className="pane text-upon type-body flex h-full flex-col justify-between gap-2 p-4 text-start">
			<h2 id="circuitry-title" className="type-title">
				Circuitry
			</h2>
			<p>
				Every box is a GElement device: switches, wires, and the parts they power. Press{' '}
				<kbd className="strand border-strand type-note px-1.5 py-0.5 whitespace-nowrap">
					Alt + Shift + G
				</kbd>{' '}
				to see the wiring.
			</p>
		</header>
	);
}
