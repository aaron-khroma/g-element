import { GDemux, GOutput, GPosition, GRotary, useSignal } from '../react/index.js';
import { Device } from './Device.js';
import { fold } from './styles.js';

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
						className="outline-brand rounded-xs p-1 text-base focus-visible:outline-2"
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
			className="border-edge flex border-b"
		>
			{TABS.map(({ signal, title }) => (
				<GPosition
					key={signal}
					signal={signal}
					id={`${signal}-tab`}
					// Only the current tab's panel is in the page.
					{...(current === signal && { 'aria-controls': `${signal}-panel` })}
					className="outline-brand g-on:border-brand g-on:font-bold -mb-px cursor-pointer border-b-2 border-transparent px-3 py-1.5 focus-visible:outline-2"
				>
					{title}
				</GPosition>
			))}
		</GRotary>
	);
}
