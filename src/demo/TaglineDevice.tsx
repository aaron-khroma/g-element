import { GDemux, GSwitch } from '../react/index.js';
import { Device } from './Device.js';

export interface Verb {
	readonly verb: string;
	readonly word: string;
	readonly href: string;
}

const VERBS: readonly Verb[] = [
	{ verb: 'Program', word: 'websites', href: '#tagline' },
	{ verb: 'Animate', word: 'motion', href: '#tagline' },
	{ verb: 'Illustrate', word: 'stories', href: '#tagline' },
	{ verb: 'Design', word: 'brands', href: '#tagline' },
];

/** Hovering or focusing a link sends its word to the sentence, and leaving brings back the first. */
export function TaglineDevice({ verbs = VERBS }: { readonly verbs?: readonly Verb[] }) {
	return (
		<Device name="tagline" label="Signal" pattern="Hover and focus">
			<div
				id="tagline"
				className="my-auto flex flex-wrap items-center justify-between gap-x-6 gap-y-3"
			>
				<ul className="grid grid-cols-2 gap-2">
					{verbs.map(({ verb, word, href }) => (
						<li key={verb}>
							<GSwitch
								wire="word"
								signal={word}
								trigger="mouseleave|mouseenter focusout|focusin"
								aria="none"
								asChild
							>
								<a
									href={href}
									className="font-brand bg-brand text-brand-950 outline-brand g-on:bg-brand-300 block px-3 py-1 font-bold uppercase transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none"
								>
									{verb}
								</a>
							</GSwitch>
						</li>
					))}
				</ul>
				<p className="text-2xl">
					{/* One steady sentence for screen readers; the changing word is decoration. */}
					<span className="sr-only">Let us be your eyes for style.</span>
					<span aria-hidden="true">
						Let us be your eyes for{' '}
						<GDemux
							as="span"
							wire="word"
							data-testid="word"
							fallback="style"
							fit="width"
							className="text-brand-upon *:g-on:translate-y-0 *:g-on:opacity-100 *:g-falling:-translate-y-3/4 inline-grid w-(--g-fit-width,auto) align-bottom italic transition-[width] duration-300 *:w-max *:translate-y-3/4 *:opacity-0 *:transition *:duration-300 *:[grid-area:1/1] motion-reduce:transition-none motion-reduce:*:transition-none"
						/>
					</span>
				</p>
			</div>
		</Device>
	);
}
