import { GDemux, GOutput, useGRotary } from '../react/index.js';
import { Device } from './Device.js';
import { pill } from './styles.js';

const SLIDES = [
	{ signal: 'dawn', title: 'Amanda Uriostegui', color: 'from-amber-200 to-amber-400' },
	{ signal: 'noon', title: 'Aaron Clement', color: 'from-sapphire-200 to-sapphire-400' },
	{ signal: 'dusk', title: 'Tim Hargrove', color: 'from-spinel-200 to-spinel-400' },
];

/** A rotary's previous and next inputs, stepping a demux of slides that pass through each other. */
export function CarouselDevice() {
	return (
		<Device
			name="carousel"
			label="Stepper"
			pattern="Carousel"
			wires={{ slide: { powered: true, signal: 'dawn' } }}
		>
			<Slides />
		</Device>
	);
}

function Slides() {
	const { previousProps, nextProps, position } = useGRotary('slide', {
		positions: SLIDES.map(({ signal }) => signal),
	});
	const at = SLIDES.findIndex(({ signal }) => signal === position);
	return (
		<section
			aria-roledescription="carousel"
			aria-label="Times of day"
			className="flex grow flex-col gap-3"
		>
			<div className="flex items-center gap-2">
				<button type="button" {...previousProps} aria-label="Previous slide" className={pill}>
					←
				</button>
				<button type="button" {...nextProps} aria-label="Next slide" className={pill}>
					→
				</button>
				<span aria-hidden="true" className="text-upon-muted ms-auto tabular-nums">
					{at + 1} / {SLIDES.length}
				</span>
			</div>
			<GDemux wire="slide" aria-live="polite" className="grid grow overflow-clip">
				{SLIDES.map(({ signal, title, color }, index) => (
					<GOutput
						key={signal}
						signal={signal}
						role="group"
						aria-roledescription="slide"
						aria-label={`${index + 1} of ${SLIDES.length}`}
						// In from the right, out to the left. With reduced motion, a plain swap.
						className={`${color} font-brand g-on:translate-x-0 g-on:opacity-100 g-falling:-translate-x-full grid translate-x-full place-items-center bg-linear-to-br text-4xl font-thin text-neutral-950 uppercase opacity-0 transition duration-500 [grid-area:1/1] motion-reduce:transition-none`}
					>
						{title}
					</GOutput>
				))}
			</GDemux>
		</section>
	);
}
