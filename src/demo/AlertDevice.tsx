import { GDemux, GOutput, GSwitch } from '../react/index.js';
import { Device } from './Device.js';
import { button, light } from './styles.js';

/** A screen reader announces the message as soon as the wire puts it on the page. */
export function AlertDevice() {
	return (
		<Device name="alert" label="Receiver" pattern="Alert">
			<div className="mt-auto flex items-center gap-3">
				<GSwitch wire="overload" className={`${button} power-alert`}>
					<span aria-hidden="true" className={light} />
					Overload
				</GSwitch>
				<GDemux wire="overload" role="alert" className="grow">
					<GOutput className="pane strand power-alert strand-on g-on:translate-x-0 g-on:opacity-100 translate-x-4 px-3 py-1.5 opacity-0 transition duration-300 motion-reduce:transition-none">
						<span className="lit">Too much current.</span> Switch it off.
					</GOutput>
				</GDemux>
			</div>
		</Device>
	);
}
