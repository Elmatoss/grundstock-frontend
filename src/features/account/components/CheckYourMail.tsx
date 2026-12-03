import { Button } from "#/components/ui/button";
import { m } from "#/paraglide/messages";
import { AuthCard } from "./AuthCard";
import { Notice } from "./Notice";

interface CheckYourMailProps {
	/** What is on its way. Must read the same whether or not the address has an account. */
	children: React.ReactNode;
	/** Back to the form, e.g. after a typo in the address. */
	onBack: () => void;
}

export function CheckYourMail({ children, onBack }: CheckYourMailProps) {
	return (
		<AuthCard title={m.account_check_mail_title()}>
			<div className="flex flex-col gap-5">
				<Notice tone="success">{children}</Notice>
				<p className="m-0 text-sm text-moon-dim">
					{m.account_check_mail_spam()}
				</p>
				<Button variant="ghost" className="self-start" onClick={onBack}>
					{m.account_check_mail_back()}
				</Button>
			</div>
		</AuthCard>
	);
}
