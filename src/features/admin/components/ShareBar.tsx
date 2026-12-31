interface ShareBarProps {
	whole: number;
	filled: number;
	/** Drawn paler, after what's filled. */
	pending?: number;
}

/** A part as the bar's width; what's above the whole is cut off. */
function widthOf(part: number, whole: number) {
	return whole > 0 ? `${Math.min(part / whole, 1) * 100}%` : "0%";
}

/** How much of a whole is used up. Not for screen readers: the figures stand next to it. */
export function ShareBar({ whole, filled, pending = 0 }: ShareBarProps) {
	return (
		<div
			aria-hidden="true"
			className="flex h-1.5 gap-0.5 overflow-hidden rounded-full bg-glow/15"
		>
			{filled > 0 && (
				<div
					className="shrink-0 bg-glow"
					style={{ width: widthOf(filled, whole) }}
				/>
			)}
			{pending > 0 && (
				<div
					className="shrink-0 bg-glow/50"
					style={{ width: widthOf(pending, whole) }}
				/>
			)}
		</div>
	);
}
