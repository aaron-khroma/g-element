import { GSwitch, usePower } from '../react/index.js';
import { Device } from './Device.js';

/** An on/off switch that starts on, so the prerendered HTML already shows it lit. */
export function SwitchDevice() {
	return (
		<Device name="switch" label="Switch" pattern="Switch" wires={{ motor: { powered: true } }}>
			<div className="mt-auto flex items-center justify-between gap-2">
				<span id="motor-label">
					Motor <Readout />
				</span>
				<GSwitch
					wire="motor"
					aria="switch"
					aria-labelledby="motor-label"
					className="group border-upon-muted outline-brand g-on:border-brand g-on:bg-brand flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border p-1 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none"
				>
					<span className="bg-upon-muted group-g-on:bg-brand-950 group-g-on:translate-x-5 size-4.5 rounded-full transition duration-200 motion-reduce:transition-none" />
				</GSwitch>
			</div>
		</Device>
	);
}

/** A component can read its wire too. The switch already announces this, so it's hidden. */
function Readout() {
	return (
		<b aria-hidden="true" className="text-brand-upon">
			{usePower('motor') ? 'on' : 'off'}
		</b>
	);
}
