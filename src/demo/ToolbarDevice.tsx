import { GReceiver, GSwitch, useGSwitchboard } from '../react/index.js';
import { Device } from './Device.js';
import { pill } from './styles.js';

const FORMATS = [
	{ wire: 'bold', label: 'Bold' },
	{ wire: 'italic', label: 'Italic' },
	{ wire: 'underline', label: 'Underline' },
];

/** Three switches as one tab stop, with the arrow keys moving between them. */
export function ToolbarDevice() {
	return (
		<Device
			name="toolbar"
			label="Switchboard"
			pattern="Toolbar"
			wires={{ bold: { powered: true } }}
		>
			<Buttons />
			{/* One element per wire, so each style switches by itself. */}
			<GReceiver wire="bold" className="g-on:font-bold mt-auto text-lg">
				<GReceiver wire="italic" className="g-on:italic">
					<GReceiver wire="underline" data-testid="sample" className="g-on:underline">
						Styled by three wires
					</GReceiver>
				</GReceiver>
			</GReceiver>
		</Device>
	);
}

function Buttons() {
	const { groupProps, itemProps } = useGSwitchboard({ orientation: 'horizontal' });
	return (
		<div {...groupProps} role="toolbar" aria-label="Text style" className="flex flex-wrap gap-2">
			{FORMATS.map(({ wire, label }, index) => (
				<GSwitch key={wire} wire={wire} {...itemProps(index)} className={pill}>
					{label}
				</GSwitch>
			))}
		</div>
	);
}
