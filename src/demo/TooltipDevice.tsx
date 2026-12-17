import { GHold, GReceiver, GSwitch } from '../react/index.js';
import { Device } from './Device.js';

/**
 * Focus opens it everywhere, and hovering does too from the `md` breakpoint up. The hold keeps it open
 * while the pointer crosses the gap to read it, and Escape closes it.
 */
export function TooltipDevice() {
	return (
		<Device name="tooltip" label="Hold" pattern="Tooltip">
			{/* A `div`, not a `p`: the tip is a `div`, which HTML doesn’t allow in a paragraph. */}
			<div className="relative mt-auto">
				Point at the{' '}
				<GSwitch
					wire="tip"
					trigger="focusout|focusin md:mouseleave|mouseenter"
					releaseDelay={300}
					aria="none"
					dismiss
					aria-describedby="hold-tip"
					className="unlit g-on:lit strand-focus cursor-help underline underline-offset-4"
				>
					sample-and-hold
				</GSwitch>
				, then at its tip.
				<GHold wire="tip" asChild>
					<GReceiver
						wire="tip"
						id="hold-tip"
						role="tooltip"
						className="pane strand g-on:strand-on g-on:visible g-on:translate-y-0 g-on:opacity-100 invisible absolute start-0 bottom-full z-10 mb-2 w-max max-w-full translate-y-1 px-3 py-1.5 opacity-0 transition-all duration-200 motion-reduce:transition-none"
					>
						It stays while you’re on it.
					</GReceiver>
				</GHold>
			</div>
		</Device>
	);
}
