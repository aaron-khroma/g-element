import { GSwitch, usePower } from '../react/index.js';
import { Device } from './Device.js';

/** An on/off switch that starts on, so the prerendered HTML already shows it lit. */
export function SwitchDevice() {
	return (
		<Device name="switch" label="Switch" pattern="Switch" wires={{ motor: { powered: true } }}>
			<div className="mt-auto flex items-center justify-between gap-2">
				<span id="motor-label" className="type-heading">
					Motor <Readout />
				</span>
				<GSwitch
					wire="motor"
					aria="switch"
					aria-labelledby="motor-label"
					className="group strand strand-focus g-on:strand-on flex h-7 w-12 shrink-0 cursor-pointer items-center px-2"
				>
					<span className="mote group-g-on:mote-on group-g-on:translate-x-6" />
					<span className="wire group-g-on:wire-on group-g-on:-translate-x-1.5" />
				</GSwitch>
			</div>
		</Device>
	);
}

/** A component can read its wire too. The switch already announces this, so it's hidden. */
function Readout() {
	const on = usePower('motor');
	return (
		<span aria-hidden="true" className={on ? 'lit' : 'unlit'}>
			{on ? 'on' : 'off'}
		</span>
	);
}
