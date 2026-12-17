import { GDemux, GOutput, GReceiver, useGRotary } from '../react/index.js';
import { Arrow } from './icons.js';
import { Device } from './Device.js';
import { button } from './styles.js';

const SLIDES = [
	{ signal: 'amanda', title: 'Amanda', color: 'from-amber-200 to-amber-400' },
	{ signal: 'aaron', title: 'Aaron', color: 'from-sapphire-200 to-sapphire-400' },
	{ signal: 'tim', title: 'Tim', color: 'from-spinel-200 to-spinel-400' },
];

/** A rotary's previous and next inputs, stepping a demux of slides that pass through each other. */
export function CarouselDevice() {
	return (
		<Device
			name="carousel"
			label="Stepper"
			pattern="Carousel"
			wires={{ slide: { powered: true, signal: 'amanda' } }}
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
			aria-label="The founders of Style Eyes Creative"
			className="flex grow flex-col gap-3"
		>
			<div className="flex items-center gap-2">
				<button
					type="button"
					{...previousProps}
					aria-label="Previous slide"
					className={`${button} h-7.5`}
				>
					<Arrow to="previous" />
				</button>
				<button type="button" {...nextProps} aria-label="Next slide" className={`${button} h-7.5`}>
					<Arrow to="next" />
				</button>
				<span aria-hidden="true" className="type-label ms-auto tabular-nums">
					{at + 1} / {SLIDES.length}
				</span>
			</div>
			{/* The slides are a backlit display: a blurred copy of the current one glows around its edges. */}
			<div className="relative isolate grid grow">
				<GReceiver
					wire="slide"
					aria-hidden="true"
					className="g-signal-[amanda]:bg-amber-400 g-signal-[aaron]:bg-sapphire-400 g-signal-[tim]:bg-spinel-400 absolute inset-0 -z-10 opacity-60 blur-lg transition-colors duration-500 motion-reduce:transition-none"
				/>
				<GDemux wire="slide" aria-live="polite" className="grid overflow-clip">
					{SLIDES.map(({ signal, title, color }, index) => (
						<GOutput
							key={signal}
							signal={signal}
							role="group"
							aria-roledescription="slide"
							aria-label={`${index + 1} of ${SLIDES.length}`}
							// In from the right, out to the left. With reduced motion, a plain swap.
							className={`${color} type-title g-on:translate-x-0 g-on:opacity-100 g-falling:-translate-x-full grid translate-x-full place-items-center bg-linear-to-br text-neutral-950 opacity-0 transition duration-500 [grid-area:1/1] motion-reduce:transition-none`}
						>
							{title}
						</GOutput>
					))}
				</GDemux>
			</div>
		</section>
	);
}
