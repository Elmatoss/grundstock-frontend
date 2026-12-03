import { cn } from "#/lib/utils";

interface NoticeProps {
	tone?: "error" | "success";
	children: React.ReactNode;
	className?: string;
}

/** A form's outcome. Errors are announced (role=alert), successes politely. */
export function Notice({ tone = "error", children, className }: NoticeProps) {
	return (
		<div
			role={tone === "error" ? "alert" : "status"}
			className={cn(
				"rounded-xs border px-4 py-3 text-sm",
				tone === "error"
					? "border-destructive/50 bg-destructive/10 text-moon"
					: "border-glow/40 bg-glow/10 text-moon",
				className,
			)}
		>
			{children}
		</div>
	);
}
