import { Link } from "@tanstack/react-router";
import { m } from "#/paraglide/messages";
import { getLocale } from "#/paraglide/runtime";
import { LegalLayout } from "./LegalLayout";

// Static per-locale drafts; move to CMS portable text later (docs/PLAN.md §5).
export function TicketbedingungenPage() {
	return (
		<LegalLayout title={m.legal_ticketbedingungen_title()}>
			{getLocale() === "en" ? <TermsEn /> : <TermsDe />}
		</LegalLayout>
	);
}

function TermsDe() {
	return (
		<>
			<p>
				Diese Bedingungen gelten für alle Tickets und Shuttle-Plätze zum
				Grundstock Festival 2027, die du auf dieser Website bestellst. Dein
				Vertragspartner ist der Neues Brett e.V. (Anschrift im{" "}
				<Link to="/impressum">Impressum</Link>).
			</p>
			<p>
				Mit deiner Bestellung stimmst du außerdem zu, dich an unsere{" "}
				<Link to="/festival-policy">Festival-Policy</Link> zu halten und keine
				verbotenen Gegenstände mitzubringen.
			</p>

			<h2>Bestellung und Vertrag</h2>
			<p>
				Mit „{m.shop_submit()}“ gibst du ein verbindliches Angebot ab. Wir
				halten deine Plätze dann frei, bis die Frist auf deiner Bestellseite
				abläuft. Diese Reservierung ist noch keine Annahme deines Angebots.
			</p>
			<p>
				Der Vertrag kommt zustande, wenn wir dir nach der Zahlung die
				Bestätigung mit deinen Tickets per E-Mail schicken. Das gilt für jede
				Zahlungsart.
			</p>
			<p>
				Bis zur Zahlung kannst du die Reservierung auf der Bestellseite
				stornieren. Zahlst du nicht rechtzeitig, verfällt sie von selbst. In
				beiden Fällen schuldest du uns nichts.
			</p>
			<p>
				Kommt dein Geld erst nach Ablauf der Frist an, können wir deine
				Bestellung noch annehmen, solange alles frei ist. Tun wir das nicht,
				bekommst du den vollen Betrag zurück.
			</p>
			<p>
				Alle Preise enthalten die gesetzliche Mehrwertsteuer. Versandkosten gibt
				es keine.
			</p>

			<h2>Einlass und Weitergabe</h2>
			<p>
				Einlass ist ab 18 Jahren. Beim Einlass zählt der QR-Code deines Tickets:
				Wer ihn vorzeigt, kommt damit rein. Gib ihn deshalb nur an die Person
				weiter, die das Ticket nutzen soll, und veröffentliche ihn nicht.
			</p>
			<p>
				Auf jedem Ticket steht der Name der Person, für die es ist. Kannst du
				nicht kommen, darfst du dein Ticket ohne unsere Zustimmung weitergeben.
				Name und E-Mail-Adresse änderst du selbst über den Link zu deinem
				Ticket. Wir nehmen keine Tickets zurück, um sie weiterzuverkaufen, und
				vermitteln auch keine.
			</p>

			<h2>Deine Schicht</h2>
			<p>
				Das Grundstock funktioniert nur, wenn alle mit anpacken. Zu welchen
				Tickets eine Schicht gehört, steht im Shop. Du suchst sie dir bei der
				Bestellung aus und verpflichtest dich, sie zu übernehmen.
			</p>
			<p>
				Bis zum Beginn des Festivals kannst du in eine andere freie Schicht
				wechseln, solange deine noch nicht angefangen hat. Gibst du dein Ticket
				weiter, geht die Schicht mit.
			</p>

			<h2>Rückgabe und Widerruf</h2>
			<p>
				Bezahlte Eintrittstickets kannst du nicht zurückgeben oder stornieren,
				und wir erstatten ihren Preis nicht. Ein Widerrufsrecht gibt es für sie
				nicht, weil das Festival einen festen Termin hat (§ 312g Abs. 2 Nr. 9
				BGB).
			</p>
			<p>
				Fällt das Festival aus, gelten deine gesetzlichen Ansprüche,
				insbesondere auf Rückzahlung des Ticketpreises.
			</p>
			<p>
				Schließen wir dich wegen grober oder wiederholter Verstöße gegen die{" "}
				<Link to="/festival-policy">Festival-Policy</Link> vom Festival aus,
				besteht kein Anspruch auf Erstattung des Ticketpreises.
			</p>
			<p>
				Deine zwingenden gesetzlichen Rechte bleiben von diesen Bedingungen
				unberührt.
			</p>

			<h2>Fragen</h2>
			<p>
				Schreib uns an{" "}
				<a href="mailto:vorstand@neues-brett.de">vorstand@neues-brett.de</a>.
			</p>
			<p>Stand: Dezember 2026</p>
		</>
	);
}

function TermsEn() {
	return (
		<>
			<p>
				These terms apply to all tickets and shuttle seats for Grundstock
				Festival 2027 that you order on this website. Your contract is with
				Neues Brett e.V. (address in the{" "}
				<Link to="/impressum">legal notice</Link>).
			</p>
			<p>
				By ordering you also agree to follow our{" "}
				<Link to="/festival-policy">festival policy</Link> and not to bring any
				prohibited items.
			</p>

			<h2>Order and contract</h2>
			<p>
				With “{m.shop_submit()}” you make a binding offer. We then hold your
				places until the time on your order page runs out. This reservation
				doesn't accept your offer yet.
			</p>
			<p>
				The contract is concluded when, after your payment, we email you the
				confirmation with your tickets. That applies to every payment method.
			</p>
			<p>
				Until you've paid, you can cancel the reservation on the order page. If
				you don't pay in time, it lapses by itself. Either way, you owe us
				nothing.
			</p>
			<p>
				If your money only arrives after the time has run out, we can still
				accept your order as long as everything is available. If we don't, you
				get the full amount back.
			</p>
			<p>All prices include VAT. There are no shipping costs.</p>

			<h2>Admission and passing a ticket on</h2>
			<p>
				You have to be 18 or older to enter. What counts at the entrance is your
				ticket's QR code: whoever shows it gets in with it. So only give it to
				the person who is going to use the ticket, and don't publish it.
			</p>
			<p>
				Every ticket carries the name of the person it's for. If you can't come,
				you may pass your ticket on without our consent. You change the name and
				email address yourself, using the link to your ticket. We don't take
				tickets back to resell them, and we don't arrange resales either.
			</p>

			<h2>Your shift</h2>
			<p>
				Grundstock only works if everyone lends a hand. The shop says which
				tickets come with a shift. You pick it when you order, and you commit to
				doing it.
			</p>
			<p>
				Until the festival starts you can switch to another free shift, as long
				as yours hasn't begun yet. If you pass your ticket on, the shift goes
				with it.
			</p>

			<h2>Returns and withdrawal</h2>
			<p>
				Once paid, admission tickets can't be returned or cancelled, and we
				don't refund their price. There is no right of withdrawal for them,
				because the festival has a fixed date (§ 312g (2) no. 9 of the German
				Civil Code, BGB).
			</p>
			<p>
				If the festival doesn't take place, you have your statutory claims, in
				particular to get the ticket price back.
			</p>
			<p>
				If we exclude you from the festival for serious or repeated violations
				of the <Link to="/festival-policy">festival policy</Link>, there is no
				entitlement to a refund of the ticket price.
			</p>
			<p>Your mandatory statutory rights remain unaffected by these terms.</p>

			<h2>Questions</h2>
			<p>
				Write to us at{" "}
				<a href="mailto:vorstand@neues-brett.de">vorstand@neues-brett.de</a>.
			</p>
			<p>Last updated: December 2026</p>
		</>
	);
}
