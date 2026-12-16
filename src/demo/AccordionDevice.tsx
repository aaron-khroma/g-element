import { GDemux, GOutput, GSwitch, usePower } from '../react/index.js';
import { Chevron } from './Chevron.js';
import { Device } from './Device.js';
import { bar, fold } from './styles.js';

const SECTIONS = [
	{
		wire: 'pullup',
		title: 'Pullup',
		body: 'The section a bus goes back to when the others are off, so one is always open.',
	},
	{ wire: 'bus', title: 'Bus', body: 'One wire at a time. Opening a section closes the others.' },
	{
		wire: 'latch',
		title: 'Latch',
		body: 'A click sets it, and it stays until something clears it.',
	},
	{
		wire: 'driver',
		title: 'Driver',
		body: 'A hover drives a wire only for as long as it lasts.',
	},
];
const PULLUP = 'pullup';

/** Four folds on a bus, which lets one wire conduct at a time and pulls the first up by default. */
export function AccordionDevice() {
	return (
		<Device
			name="accordion"
			label="Bus"
			pattern="Accordion"
			buses={{ sections: { wires: SECTIONS.map(({ wire }) => wire), pullup: PULLUP } }}
		>
			<div>
				{SECTIONS.map((section) => (
					<Section key={section.wire} {...section} />
				))}
			</div>
		</Device>
	);
}

function Section({ wire, title, body }: (typeof SECTIONS)[number]) {
	const open = usePower(wire);
	return (
		<div className="border-edge border-t last:border-b">
			<h4>
				<GSwitch
					wire={wire}
					aria="expanded"
					id={`${wire}-header`}
					// Open, the pullup can't be closed: only opening another section does that.
					{...(wire === PULLUP && open && { 'aria-disabled': true })}
					className={`${bar} text-base`}
				>
					{title}
					<Chevron />
				</GSwitch>
			</h4>
			<GDemux wire={wire} id={`${wire}-section`} fit="height" className={fold}>
				<GOutput role="region" aria-labelledby={`${wire}-header`} className="pb-3">
					{body}
				</GOutput>
			</GDemux>
		</div>
	);
}
