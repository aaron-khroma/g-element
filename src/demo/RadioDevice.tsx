import { GPosition, GReceiver, GRotary } from '../react/index.js';
import { Device } from './Device.js';
import { button, light } from './styles.js';

const GEMS = ['amber', 'sapphire', 'spinel'] as const;

/** A rotary sends the chosen position as its wire's signal, and the gem lights up in that color. */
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
					<Gem />
				</GReceiver>
			</div>
		</Device>
	);
}

/** A cut stone, seen from the side. It's drawn in the color of the text around it. */
function Gem() {
	return (
		<svg
			aria-hidden="true"
			viewBox="0 0 32 56"
			className="icon h-14 w-8 overflow-visible drop-shadow-[0_0_0.5rem_var(--power-glow)]"
		>
			<path d="M16 .5 31.5 14v28L16 55.5.5 42V14zM16 .5v13.5M16 55.5V42M.5 14 9 20v16L.5 42M31.5 14 23 20v16l8.5 6M16 14l7 6v16l-7 6-7-6V20z" />
		</svg>
	);
}
