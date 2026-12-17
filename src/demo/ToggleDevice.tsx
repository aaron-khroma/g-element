import { GReceiver, GSwitch } from '../react/index.js';
import { Device } from './Device.js';
import { button, light } from './styles.js';

/** The smallest circuit, drawn as one: a switch, its wire, and a mote that lights up at the end. */
export function ToggleDevice() {
	return (
		<Device name="toggle" label="Toggle" pattern="Button">
			<div className="mt-auto flex items-center">
				<GSwitch wire="lamp" className={button}>
					<span aria-hidden="true" className={light} />
					Lamp
				</GSwitch>
				<GReceiver wire="lamp" className="wire g-on:wire-on" />
				<GReceiver wire="lamp" data-testid="lamp" className="mote g-on:mote-on" />
			</div>
		</Device>
	);
}
