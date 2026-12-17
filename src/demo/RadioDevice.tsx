import { GPosition, GReceiver, GRotary } from '../react/index.js';
import { Device } from './Device.js';
import { button, light } from './styles.js';

const GEMS = ['amber', 'sapphire', 'spinel'] as const;

/** A rotary sends the chosen position as its wire's signal, and the lozenge lights up in that color. */
export function RadioDevice() {
	return (
		<Device
			name="radio"
			label="Rotary"
			pattern="Radio group"
			wires={{ gem: { powered: true, signal: 'amber' } }}
		>
			<div className="mt-auto flex items-center justify-between gap-3">
				<GRotary wire="gem" positions={GEMS} aria-label="Gem" className="flex flex-wrap gap-2">
					{GEMS.map((gem) => (
						<GPosition key={gem} signal={gem} className={`${button} capitalize`}>
							<span aria-hidden="true" className={light} />
							{gem}
						</GPosition>
					))}
				</GRotary>
				<GReceiver
					wire="gem"
					data-testid="gem"
					className="text-(--power) g-signal-[amber]:power-alert g-signal-[sapphire]:power-admin g-signal-[spinel]:power-debug transition-colors duration-500 motion-reduce:transition-none"
				>
					<Lozenge />
				</GReceiver>
			</div>
		</Device>
	);
}

/** The Style Eyes logo mark, outlined in the color of the text around it. */
function Lozenge() {
	return (
		<svg
			aria-hidden="true"
			viewBox="0 0 139 240"
			className="icon h-20 w-auto overflow-visible drop-shadow-[0_0_0.5rem_var(--power-glow)]"
		>
			<path d="M77.5882 14.4069C80.1174 18.7836 81.4489 23.7493 81.4489 28.8042C81.4489 33.8591 80.1174 38.8248 77.5882 43.2015L33.2594 120.006L65.1048 175.207L48.5006 204.008L0 120.006L69.2829 0L77.5882 14.4069Z" />
			<path d="M90.0718 35.998L73.4421 64.7991L105.288 120.006L60.9714 196.805C58.4441 201.181 57.1135 206.145 57.1135 211.199C57.1135 216.253 58.4441 221.217 60.9714 225.593L69.2512 240L138.566 120.006L90.0718 35.998Z" />
			<path d="M69.2829 72.0024L41.571 120.006L69.2829 168.004L96.9949 120.006L69.2829 72.0024Z" />
		</svg>
	);
}
