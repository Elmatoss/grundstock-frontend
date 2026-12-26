import { encode } from "uqr";

// What the standard asks for on every side, or scanners may not find the code
const QUIET_ZONE = 4;

interface QrCodeProps {
	value: string;
	label: string;
}

/** Black on white whatever the page's colours are: many scanners can't read a light code on a dark ground. */
export function QrCode({ value, label }: QrCodeProps) {
	const { data, size } = encode(value, { ecc: "Q", border: QUIET_ZONE });
	const darkModules = data
		.flatMap((row, y) =>
			row.map((isDark, x) => (isDark ? `M${x} ${y}h1v1h-1z` : "")),
		)
		.join("");

	return (
		<svg
			role="img"
			aria-label={label}
			viewBox={`0 0 ${size} ${size}`}
			shapeRendering="crispEdges"
			className="block w-full max-w-72"
		>
			<rect width={size} height={size} fill="#fff" />
			<path d={darkModules} fill="#000" />
		</svg>
	);
}
