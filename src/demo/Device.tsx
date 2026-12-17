import { GDevice, type GDeviceProps } from '../react/index.js';
import type { ReactNode } from 'react';

export interface DeviceProps extends Pick<GDeviceProps, 'wires' | 'buses'> {
	/** The device's name. Its wires are bundled under it, so devices never share one by accident. */
	readonly name: string;
	readonly label: string;
	/** The WAI-ARIA pattern it implements, or what it shows. */
	readonly pattern: string;
	readonly children: ReactNode;
}

/**
 * One labeled device: a pane of glass that fills its place in the grid, with wires of its own. Each pane
 * stacks by itself, so the one in use is raised for its popups to cover its neighbors.
 */
export function Device({ name, label, pattern, wires, buses, children }: DeviceProps) {
	return (
		<GDevice name={name} {...(wires && { wires })} {...(buses && { buses })}>
			<article
				aria-labelledby={`${name}-label`}
				className="pane text-upon type-body flex h-full flex-col gap-3 p-4 text-start focus-within:z-20 hover:z-10"
			>
				<header className="flex flex-wrap items-baseline justify-between gap-x-3">
					<h3 id={`${name}-label`} className="type-title whitespace-nowrap">
						{label}
					</h3>
					<p className="text-upon-muted type-note">{pattern}</p>
				</header>
				{children}
			</article>
		</GDevice>
	);
}
