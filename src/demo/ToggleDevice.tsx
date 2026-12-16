import { GReceiver, GSwitch } from '../react/index.js';
import { Device } from './Device.js';
import { pill } from './styles.js';

/** The smallest circuit: a switch, a wire, and a receiver that lights up. */
export function ToggleDevice() {
	return (
		<Device name="toggle" label="Toggle" pattern="Button">
			<div className="mt-auto flex items-center justify-between gap-2">
				<GSwitch wire="lamp" className={pill}>
					Lamp
				</GSwitch>
				<GReceiver
					wire="lamp"
					data-testid="lamp"
					className="border-edge g-on:border-brand g-on:bg-brand g-on:shadow-brand size-10 rounded-full border transition-all duration-500 g-on:shadow-[0_0_1.5rem] motion-reduce:transition-none"
				/>
			</div>
		</Device>
	);
}
