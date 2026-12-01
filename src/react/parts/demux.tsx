import {
	createContext,
	useCallback,
	useContext,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
	type HTMLAttributes,
	type ReactNode,
	type Ref,
	type RefObject,
} from 'react';
import type { Circuit, Signal } from '../../core/index.js';
import { useBoard } from '../context.js';
import { useWire, useWirePath } from '../hooks.js';
import { useReceiver } from '../receiver.js';
import { holdWhileMoving } from '../settle.js';
import { useMergedRef } from '../slot.js';

/** Which of the box's sizes follow its powered outputs. */
export type Fit = 'height' | 'width' | 'both';

/**
 * Where an output is in its own transition. `entering` is the frame an incoming output spends
 * mounted with its off styles, so that rising has somewhere to transition from.
 */
type Phase = 'off' | 'entering' | 'rising' | 'on' | 'falling';

/** What a demux shares with its outputs. */
interface Demux {
	readonly circuit: Circuit;
	readonly wirePath: string;
	readonly powered: boolean;
	readonly signal: Signal;
	/** Size the box to an output while it's powered. Returns a function that stops. `null` without `fit`. */
	readonly fitTo: ((output: Element) => () => void) | null;
}

const DemuxContext = createContext<Demux | null>(null);

function useDemux(): Demux {
	const demux = useContext(DemuxContext);
	if (demux === null) throw new Error('<GOutput> must be used inside a <GDemux>.');
	return demux;
}

/** The output's own measurement, as `data-g-*` attributes like a receiver's. */
interface OutputAttributes {
	readonly 'data-g-power': 'on' | 'off';
	readonly 'data-g-edge': 'off' | 'rising' | 'on' | 'falling';
	readonly inert?: true;
}

/** The phase an output moves to when its power changes. */
function nextPhase(phase: Phase, powered: boolean): Phase {
	if (powered) {
		// Powered from nothing: mount for a frame with the off styles, before rising.
		if (phase === 'off') return 'entering';

		// Reversing mid-fall rises from wherever the transition has got to, on the same element.
		if (phase === 'falling') return 'rising';

		// Already entering, rising or on.
		return phase;
	}

	// An output that never got to rise has nothing to animate out, so it's gone at once.
	if (phase === 'entering') return 'off';

	// A shown output falls, staying mounted until its transition ends.
	if (phase === 'rising' || phase === 'on') return 'falling';

	// Already falling or off.
	return phase;
}

/** What CSS sees of an output in each phase. */
function attributesFor(phase: Phase): OutputAttributes {
	return {
		// On while it rises, so `[data-g-power='on']` styles are what rising transitions to.
		'data-g-power': phase === 'rising' || phase === 'on' ? 'on' : 'off',

		// Entering looks like off: that frame is spent with the off styles.
		'data-g-edge': phase === 'entering' || phase === 'off' ? 'off' : phase,

		// An outgoing output can't be focused or clicked, and leaves the accessibility tree.
		...(phase === 'falling' && { inert: true }),
	};
}

interface OutputProps extends HTMLAttributes<HTMLElement> {
	readonly powered: boolean;
	/** Rise in when first mounted powered, rather than starting on. */
	readonly appear?: boolean;
	/** Called once the output has finished falling, or stopped before it rose. */
	readonly onGone?: () => void;
	readonly as?: 'div' | 'span';
	readonly ref?: Ref<Element> | undefined;
}

/**
 * One output: mounted while it's powered or still falling. Its phase follows its power, and its
 * edges settle when its own transitions end, as a receiver's do.
 */
function Output({
	powered,
	appear = false,
	onGone,
	as: Tag = 'div',
	ref,
	children,
	...props
}: OutputProps): ReactNode {
	const { circuit, wirePath, fitTo } = useDemux();

	// The phase starts from the power at mount. Outputs mounted with the demux start on, so
	// starting states never animate and the prerendered HTML shows them. Only an output the demux
	// adds later (a new signal's text) asks to appear, and rises in.
	const [phase, setPhase] = useState<Phase>(() => {
		if (!powered) return 'off';
		return appear ? 'entering' : 'on';
	});

	// The power this output last rendered with, kept as state so a change can be noticed.
	const [wasPowered, setWasPowered] = useState(powered);

	// When the power has changed, move the phase on during this render, not in an effect after
	// it. React then renders again at once, before touching the DOM, so the page never shows the
	// new power with the old phase. Recording the new power first is what stops it looping.
	if (powered !== wasPowered) {
		setWasPowered(powered);
		setPhase(nextPhase(phase, powered));
	}

	const element = useRef<Element | null>(null);
	const merged = useMergedRef(ref, element);

	useLayoutEffect(() => {
		const output = element.current;

		if (phase === 'entering') {
			if (output === null) return;
			// Compute the off styles now, so the change to rising transitions from them. Without
			// this, the browser could first style the element already rising, with nothing to animate.
			output.getBoundingClientRect();
			const frame = requestAnimationFrame(() => {
				setPhase((current) => (current === 'entering' ? 'rising' : current));
			});
			return () => cancelAnimationFrame(frame);
		}

		if (phase === 'rising' || phase === 'falling') {
			const settled = phase === 'rising' ? 'on' : 'off';
			const settle = () => setPhase((current) => (current === phase ? settled : current));
			if (output === null) return settle();

			// The output's motion also holds the wire's edge, when its power is what changed.
			let held = false;
			const stop = holdWhileMoving(output, () => {
				held = true;
				const done = circuit.holdEdge(wirePath);
				return () => {
					done();
					settle();
				};
			});
			// Nothing moves, so the edge is over as soon as it starts.
			if (!held) settle();
			return stop;
		}

		return undefined;
	}, [phase, circuit, wirePath]);

	// Gone once it settles off; for an output the demux made, that's when it can be dropped.
	useLayoutEffect(() => {
		if (phase === 'off') onGone?.();
	}, [phase, onGone]);

	// An incoming or powered output sizes the box; an outgoing one doesn't.
	const fitting = phase === 'entering' || phase === 'rising' || phase === 'on';
	useLayoutEffect(() => {
		if (!fitting || fitTo === null || element.current === null) return;
		return fitTo(element.current);
	}, [fitting, fitTo]);

	if (phase === 'off') return null;
	return (
		<Tag {...props} {...attributesFor(phase)} ref={merged}>
			{children}
		</Tag>
	);
}

/**
 * Size a box to its fitted outputs: the largest of each, in `--g-fit-height` and
 * `--g-fit-width`, kept up to date as their content changes. With nothing fitted, both are 0.
 */
function useFit(box: RefObject<Element | null>, fit: Fit | undefined) {
	return useMemo(() => {
		if (fit === undefined) return null;
		const fitted = new Set<Element>();

		const refit = () => {
			const element = box.current;
			if (!(element instanceof HTMLElement)) return;
			let height = 0;
			let width = 0;
			for (const output of fitted) {
				if (!(output instanceof HTMLElement)) continue;
				// Layout sizes, which a transform (a rise that scales in, say) doesn't change.
				height = Math.max(height, output.offsetHeight);
				width = Math.max(width, output.offsetWidth);
			}
			if (fit !== 'width') element.style.setProperty('--g-fit-height', `${height}px`);
			if (fit !== 'height') element.style.setProperty('--g-fit-width', `${width}px`);
		};

		// Content that changes size (an image loading, text wrapping) re-fits the box.
		const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(refit);

		const fitTo = (output: Element) => {
			fitted.add(output);
			observer?.observe(output);
			refit();
			return () => {
				fitted.delete(output);
				observer?.unobserve(output);
				refit();
			};
		};

		return { fitTo, refit };
	}, [box, fit]);
}

/** Text outputs: one per signal still showing, each made by `render`. */
function Texts({ render }: { readonly render: (signal: Signal) => ReactNode }): ReactNode {
	const { powered, signal } = useDemux();

	// The signals with an output: the current one, and any still falling. Each new one rises in.
	const [kept, setKept] = useState<readonly { signal: Signal; appear: boolean }[]>(() =>
		powered ? [{ signal, appear: false }] : [],
	);
	if (powered && !kept.some((output) => output.signal === signal)) {
		setKept([...kept, { signal, appear: true }]);
	}

	const forget = useCallback((gone: Signal) => {
		setKept((list) =>
			list.some((output) => output.signal === gone)
				? list.filter((output) => output.signal !== gone)
				: list,
		);
	}, []);

	return kept.map((output) => (
		<Output
			key={output.signal === null ? 'null' : `signal:${output.signal}`}
			as="span"
			powered={powered && signal === output.signal}
			appear={output.appear}
			onGone={() => forget(output.signal)}
			{...(output.signal !== null && { 'data-g-signal': output.signal })}
		>
			{render(output.signal)}
		</Output>
	));
}

const showSignal = (signal: Signal): ReactNode => signal;

export interface GDemuxProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
	readonly wire: string;
	/**
	 * The outputs: `<GOutput>`s, each powered by its signal (or, without one, whenever the wire
	 * is). Or a function from the signal to an output's content. Left out, the signal's text.
	 */
	readonly children?: ReactNode | ((signal: Signal) => ReactNode);
	/** Shown while the wire is off, with its own edges like any output. */
	readonly fallback?: ReactNode;
	/** Set `--g-fit-height`, `--g-fit-width`, or both on the box, from its powered outputs' sizes. */
	readonly fit?: Fit;
	/** The box's element. Defaults to `div`; `span` sits in a line of text. */
	readonly as?: 'div' | 'span';
	/** A name for the overlay. Defaults to the element's `id`, else its tag name. */
	readonly label?: string;
	readonly ref?: Ref<Element>;
}

/**
 * A demultiplexer: a box that routes its wire's power to the output matching the signal. When the
 * signal changes, the old output falls while the new one rises, each with its own `data-g-edge`, so
 * CSS can cross-fade them in place. With `fit`, the box gets the incoming output's size to
 * transition to. The box itself is a receiver of the wire.
 */
export function GDemux({
	wire,
	children = showSignal,
	fallback,
	fit,
	as: Tag = 'div',
	label,
	ref,
	...props
}: GDemuxProps): ReactNode {
	const { circuit } = useBoard();
	const wirePath = useWirePath(wire);
	const { powered, signal } = useWire(wire);
	const receiver = useReceiver(wire, { ...(label !== undefined && { label }) });

	// The box, for fitting, alongside the receiver's own connection to the wire.
	const box = useRef<Element | null>(null);
	const connect = receiver.ref;
	const own = useCallback(
		(element: Element | null) => {
			box.current = element;
			const disconnect = connect(element);
			return () => {
				box.current = null;
				disconnect?.();
			};
		},
		[connect],
	);
	const merged = useMergedRef(ref, own);

	const fitter = useFit(box, fit);
	// After the outputs' own effects, which run first: size the box even with nothing fitted.
	useLayoutEffect(() => fitter?.refit(), [fitter]);

	const fitTo = fitter?.fitTo ?? null;
	const demux = useMemo(
		() => ({ circuit, wirePath, powered, signal, fitTo }),
		[circuit, wirePath, powered, signal, fitTo],
	);

	return (
		<DemuxContext value={demux}>
			<Tag {...props} {...receiver} ref={merged}>
				{fallback !== undefined && (
					<Output as="span" powered={!powered}>
						{fallback}
					</Output>
				)}
				{typeof children === 'function' ? <Texts render={children} /> : children}
			</Tag>
		</DemuxContext>
	);
}

export interface GOutputProps extends HTMLAttributes<HTMLElement> {
	/** The signal that powers this output. Left out, it's powered whenever the wire is. */
	readonly signal?: string;
	/** Defaults to `div`. */
	readonly as?: 'div' | 'span';
	readonly ref?: Ref<Element>;
}

/**
 * An output of the nearest `<GDemux>`. It's mounted while powered, and while it falls after,
 * with `data-g-power` and `data-g-edge` of its own.
 */
export function GOutput({ signal, ...props }: GOutputProps): ReactNode {
	const demux = useDemux();
	const powered = demux.powered && (signal === undefined || signal === demux.signal);
	return (
		<Output
			{...props}
			powered={powered}
			{...(signal !== undefined && { 'data-g-signal': signal })}
		/>
	);
}
