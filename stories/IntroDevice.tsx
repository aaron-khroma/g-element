/** What the page is, and how to see its wiring. It has no wires, so it isn't a circuit device. */
export function IntroDevice() {
	return (
		<header className="from-brand-300 to-brand-500 text-brand-950 flex h-full flex-col justify-between gap-2 bg-linear-to-br p-4 text-start text-sm">
			<h2 className="font-brand text-4xl leading-9 font-thin uppercase">Circuitry</h2>
			<p>
				Every box is a <b>GElement</b> device: switches, wires, and the parts they power. Press{' '}
				<kbd className="font-bold whitespace-nowrap">Alt + Shift + G</kbd> to see the wiring.
			</p>
		</header>
	);
}
