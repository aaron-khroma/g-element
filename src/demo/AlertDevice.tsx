import { GDemux, GOutput, GSwitch } from '../react/index.js';
import { Device } from './Device.js';
import { pill } from './styles.js';

/** A screen reader announces the message as soon as the wire puts it on the page. */
export function AlertDevice() {
	return (
		<Device name="alert" label="Receiver" pattern="Alert">
			<div className="mt-auto flex items-center gap-3">
				<GSwitch wire="overload" className={pill}>
					Overload
				</GSwitch>
				<GDemux wire="overload" role="alert" className="grow">
					<GOutput className="bg-alert g-on:translate-x-0 g-on:opacity-100 translate-x-4 rounded-sm px-3 py-1.5 text-neutral-950 opacity-0 transition duration-300 motion-reduce:transition-none">
						<b>Too much current.</b> Switch it off.
					</GOutput>
				</GDemux>
			</div>
		</Device>
	);
}
