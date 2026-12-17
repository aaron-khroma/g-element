import { GDemux, GOutput, GSwitch, useCircuit, useGSwitchboard } from '../react/index.js';
import { Chevron } from './icons.js';
import { Device } from './Device.js';
import { button } from './styles.js';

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
					className={button}
				>
					Actions
					<Chevron />
				</GSwitch>
				<GDemux
					wire="done"
					role="status"
					fallback="Nothing yet"
					className="type-label grid justify-items-end *:[grid-area:1/1] *:opacity-0 *:transition-opacity *:duration-200 *:g-on:opacity-100 motion-reduce:*:transition-none"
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
			className="pane strand strand-on type-label flex w-40 flex-col p-1"
		>
			{ACTIONS.map((action, index) => (
				<button
					key={action}
					type="button"
					role="menuitem"
					{...itemProps(index)}
					onClick={() => choose(action)}
					className="group/item unlit focus:lit hover:lit flex cursor-pointer items-center gap-2 px-2 py-1.5 text-start outline-none"
				>
					<span aria-hidden="true" className="mote group-focus/item:mote-on" />
					{action}
				</button>
			))}
		</div>
	);
}
