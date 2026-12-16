import { GDemux, GOutput, GSwitch, useCircuit, useGSwitchboard } from '../react/index.js';
import { Chevron } from './Chevron.js';
import { Device } from './Device.js';

const NAME = 'menu';
const ACTIONS = ['Duplicate', 'Rename', 'Archive'];

/**
 * A button that opens a menu: focus moves in, the arrow keys move through it, and Escape or leaving
 * closes it. On small screens it also stops the page from scrolling behind it.
 */
export function MenuDevice() {
	return (
		<Device name={NAME} label="Dismiss" pattern="Menu button">
			<div className="relative mt-auto flex items-center justify-between gap-3">
				<GSwitch
					wire="actions"
					dismiss
					focusin
					noscroll="max-md"
					id="menu-button"
					aria-haspopup="menu"
					className="group border-edge outline-brand g-on:border-brand flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1 focus-visible:outline-2 focus-visible:outline-offset-2"
				>
					Actions
					<Chevron />
				</GSwitch>
				<GDemux
					wire="done"
					role="status"
					fallback="Nothing yet"
					className="text-upon-muted grid justify-items-end *:[grid-area:1/1] *:opacity-0 *:transition-opacity *:duration-200 *:g-on:opacity-100 motion-reduce:*:transition-none"
				/>
				<GDemux wire="actions" id="menu-popup" className="absolute start-0 top-full z-20 pt-1">
					<GOutput className="g-on:translate-y-0 g-on:opacity-100 -translate-y-2 opacity-0 transition duration-200 motion-reduce:transition-none">
						<Menu />
					</GOutput>
				</GDemux>
			</div>
		</Device>
	);
}

// The demux mounts the menu each time it opens, so the arrow keys always start at the first item.
function Menu() {
	const circuit = useCircuit();
	const { groupProps, itemProps } = useGSwitchboard({ orientation: 'vertical' });

	const choose = (action: string) => {
		circuit.power(`${NAME}/done`, true, { signal: action });
		// Back to the button first, so focus isn't lost with the menu.
		document.getElementById('menu-button')?.focus();
		circuit.trip(`${NAME}/actions`);
	};

	return (
		<div
			{...groupProps}
			role="menu"
			aria-labelledby="menu-button"
			className="border-edge bg-surface flex w-40 flex-col rounded-sm border py-1 shadow-lg"
		>
			{ACTIONS.map((action, index) => (
				<button
					key={action}
					type="button"
					role="menuitem"
					{...itemProps(index)}
					onClick={() => choose(action)}
					className="focus:bg-brand focus:text-brand-950 hover:bg-brand hover:text-brand-950 cursor-pointer px-3 py-1.5 text-start outline-none"
				>
					{action}
				</button>
			))}
		</div>
	);
}
