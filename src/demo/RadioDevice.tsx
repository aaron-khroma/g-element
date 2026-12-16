import { GPosition, GReceiver, GRotary } from '../react/index.js';
import { Device } from './Device.js';
import { pill } from './styles.js';

const GEMS = ['amber', 'sapphire', 'spinel'] as const;

/** A rotary sends the chosen position as its wire's signal, and the gem is styled by that signal. */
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
						<GPosition key={gem} signal={gem} className={`${pill} capitalize`}>
							{gem}
						</GPosition>
					))}
				</GRotary>
				<GReceiver
					wire="gem"
					data-testid="gem"
					className="g-signal-[amber]:bg-amber-500 g-signal-[sapphire]:bg-sapphire-500 g-signal-[spinel]:bg-spinel-500 h-14 w-8 shrink-0 transition-colors duration-500 [clip-path:polygon(50%_0,100%_25%,100%_75%,50%_100%,0_75%,0_25%)] motion-reduce:transition-none"
				/>
			</div>
		</Device>
	);
}
