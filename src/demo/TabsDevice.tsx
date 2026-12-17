import { GDemux, GOutput, GPosition, GRotary, useSignal } from '../react/index.js';
import { Device } from './Device.js';
import { fold, light } from './styles.js';

const TABS = [
	{
		signal: 'wire',
		title: 'Wire',
		body: 'A named connection. It carries power, which is on or off, and a signal, which says what it’s on with.',
	},
	{
		signal: 'switch',
		title: 'Switch',
		body: 'An input that drives a wire, from a click, a hover, focus, or any other event.',
	},
	{
		signal: 'receiver',
		title: 'Receiver',
		body: 'Any element connected to a wire. It shows the wire’s state in attributes, and CSS does the rest.',
	},
];

/** A rotary as a tab list, choosing which of the demux's outputs is powered. */
export function TabsDevice() {
	return (
		<Device
			name="tabs"
			label="Demux"
			pattern="Tabs"
			wires={{ part: { powered: true, signal: 'wire' } }}
		>
			<Tabs />
			<GDemux wire="part" fit="height" className={fold}>
				{TABS.map(({ signal, body }) => (
					<GOutput
						key={signal}
						signal={signal}
						role="tabpanel"
						id={`${signal}-panel`}
						aria-labelledby={`${signal}-tab`}
						tabIndex={0}
						className="strand-focus"
					>
						{body}
					</GOutput>
				))}
			</GDemux>
		</Device>
	);
}

function Tabs() {
	const current = useSignal('part');
	return (
		<GRotary
			wire="part"
			positions={TABS.map(({ signal }) => signal)}
			aria="tablist"
			orientation="horizontal"
			aria-label="Parts of a circuit"
			className="flex"
		>
			{TABS.map(({ signal, title }) => (
				<GPosition
					key={signal}
					signal={signal}
					id={`${signal}-tab`}
					// Only the current tab's panel is in the page.
					{...(current === signal && { 'aria-controls': `${signal}-panel` })}
					className="group strand-focus unlit type-heading g-on:lit grid cursor-pointer gap-1.5 pt-1 text-start"
				>
					<span className="pe-6">{title}</span>
					{/* One strand under all the tabs, with a mote at the start of each. */}
					<span aria-hidden="true" className="flex items-center">
						<span className={light} />
						<span className="wire group-g-on:wire-on" />
					</span>
				</GPosition>
			))}
			<span aria-hidden="true" className="wire mb-[2.5px] self-end" />
		</GRotary>
	);
}
