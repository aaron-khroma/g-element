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

/** One labeled device: a box that fills its place in the grid, with wires of its own. */
export function Device({ name, label, pattern, wires, buses, children }: DeviceProps) {
	return (
		<GDevice name={name} {...(wires && { wires })} {...(buses && { buses })}>
			<article
				aria-labelledby={`${name}-label`}
				className="border-edge bg-surface text-upon flex h-full flex-col gap-3 border p-4 text-start text-sm"
			>
				<header className="flex flex-wrap items-baseline justify-between gap-x-3">
					<h3
						id={`${name}-label`}
						className="font-brand text-3xl leading-8 font-thin whitespace-nowrap uppercase"
					>
						{label}
					</h3>
					<p className="text-upon-muted text-xs">{pattern}</p>
				</header>
				{children}
			</article>
		</GDevice>
	);
}
