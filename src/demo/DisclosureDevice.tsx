import { GDemux, GOutput, GSwitch } from '../react/index.js';
import { Chevron } from './Chevron.js';
import { Device } from './Device.js';
import { bar, fold } from './styles.js';

/** One switch and a demux with a single output, sized to fit it. */
export function DisclosureDevice() {
	return (
		<Device name="disclosure" label="Fold" pattern="Disclosure">
			<div>
				<GSwitch wire="details" aria="expanded" className={bar}>
					How does it move?
					<Chevron />
				</GSwitch>
				<GDemux wire="details" id="details-fold" fit="height" className={fold}>
					<GOutput>The box measures what’s inside, and CSS animates to that height.</GOutput>
				</GDemux>
			</div>
		</Device>
	);
}
