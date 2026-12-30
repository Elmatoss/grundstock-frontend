import { site } from "#/lib/site";
import { getLocale } from "#/paraglide/runtime";

// Not decided or not built yet; Datenschutz.test.tsx fails once production would show one
function OpenPoint({ children }: { children: string }) {
	return (
		<mark>
			[{getLocale() === "en" ? "Still open" : "Noch offen"}: {children}]
		</mark>
	);
}

/** Sections 8 and 9 of the privacy policy, for as long as we sell tickets ourselves. */
export function ShopPrivacyDe() {
	return (
		<>
			<h2>8. Bestellungen, Tickets und Schichten</h2>
			<p>
				Wenn du bei uns Tickets bestellst, speichern wir deinen Vor- und
				Nachnamen, deine E-Mail-Adresse, was du zu welchem Preis bestellst, eine
				Bestellnummer sowie Stand und Zeitpunkte deiner Bestellung. Zu jedem
				Ticket speichern wir, für wen es ist und, falls eine Schicht dazugehört,
				welche. Das brauchen wir, um den Vertrag mit dir zu erfüllen: für deine
				Tickets, den Einlass und die Schichten (Art. 6 Abs. 1 lit. b DSGVO).
				Ohne diese Angaben können wir dir keine Tickets verkaufen. Die
				E-Mail-Adressen anderer Personen sind freiwillig; was wir mit deren
				Daten machen, steht in Abschnitt 9.
			</p>
			<p>
				Bestellst du, ohne angemeldet zu sein, und gibt es zu deiner
				E-Mail-Adresse noch kein Konto, legen wir schon mit der Bestellung eins
				an: nur mit der Adresse und deiner Sprache, ohne Namen und ohne
				Passwort. Ihm ordnen wir deine Bestellungen und Tickets zu (Art. 6 Abs.
				1 lit. b DSGVO).
			</p>
			<p>
				Sobald die Bestellung bezahlt ist, bekommt jedes Ticket einen zufälligen
				Code (als QR-Code) und einen persönlichen Link, der bis zum Ende des
				Festivals funktioniert. Du bekommst alle Tickets deiner Bestellung per
				E-Mail. Der Versand läuft wie in Abschnitt 7 beschrieben; wir speichern
				außerdem, zu welcher Bestellung eine E-Mail gehört.
			</p>
			<p>
				Die Zahlung wickelt die Mollie B.V., Keizersgracht 126, 1015 CW
				Amsterdam, Niederlande, ab. Mollie bekommt von uns den Betrag, die
				Bestellnummer und die interne Nummer deiner Bestellung, die bestellten
				Produkte mit Preisen, deine Sprache und den Link zurück zu deiner
				Bestellung, aber weder Namen noch E-Mail-Adressen. Deine Zahlungsdaten
				gibst du direkt bei Mollie ein. Für deren Verarbeitung ist Mollie selbst
				verantwortlich; mehr dazu steht in der{" "}
				<a
					href="https://www.mollie.com/privacy"
					target="_blank"
					rel="noopener noreferrer"
				>
					Datenschutzerklärung von Mollie
				</a>
				. Wir speichern zu jeder Zahlung, Erstattung und Rückbuchung Art,
				Betrag, Stand, Zeitpunkte und die Nummer bei Mollie, bei einer
				automatischen Erstattung auch den Grund, aber keine Karten- oder
				Kontodaten. In unserem Konto bei Mollie können wir je nach Zahlungsart
				auch einen Teil deiner Karten- oder Kontodaten einsehen (Art. 6 Abs. 1
				lit. b DSGVO).
			</p>
			<p>
				Bezahlst du per Überweisung, überweist du auf ein Konto von Mollie. Mit
				dem Geld bekommt Mollie von deiner Bank den Namen der Kontoinhaber:in,
				die IBAN, den Betrag und den Verwendungszweck. Wohin du überweist,
				schicken wir dir per E-Mail, dazu eine Woche vor Ablauf der Frist eine
				Erinnerung, falls noch kein Geld da ist. Dafür speichern wir auch, bis
				wann du überweisen sollst (Art. 6 Abs. 1 lit. b DSGVO).
			</p>
			<p>
				Deine Bestellung sehen die Admins unseres Vereins: Namen,
				E-Mail-Adressen, Tickets, Schichten, Zahlungen und ob unsere E-Mails
				angekommen sind. Stimmt deine E-Mail-Adresse nicht, können sie die
				Bestellung mit deinen Tickets einer anderen Adresse zuordnen. Wann sich
				der Stand einer Bestellung geändert hat und welcher Admin daran
				beteiligt war, protokollieren wir, um Änderungen nachvollziehen zu
				können (Art. 6 Abs. 1 lit. f DSGVO).
			</p>
			<p>
				Wie bei der Anmeldung (Abschnitt 7) begrenzen wir zum Schutz vor
				Missbrauch auch, wie oft man bestellen, eine Zahlung beginnen,
				Bestellungen oder Tickets abrufen und ändern kann, für wen ein Ticket
				ist. Dafür zählen wir Anfragen höchstens eine Stunde lang je IP-Adresse,
				Konto und Bestellung. Öffnest du ein Ticket mit seinem Code oder gibst
				du es weiter, zählen wir auch je E-Mail-Adresse, die du dabei angibst
				(diese nur als Hash). Überweisungen kann man je Konto höchstens drei am
				Tag beginnen; das sehen wir an den gespeicherten Zahlungen. Auch beim
				Bestellen löst dein Browser die Rechenaufgabe von ALTCHA (Art. 6 Abs. 1
				lit. f DSGVO).
			</p>
			<p>
				Bezahlte Bestellungen und ihre Zahlungen bewahren wir so lange auf, wie
				es das Gesetz verlangt (Art. 6 Abs. 1 lit. c DSGVO).{" "}
				<OpenPoint>wie lange das ist</OpenPoint>
			</p>
			<p>
				Bestellungen, für die es keine Tickets gab, etwa weil sie nie bezahlt
				wurden, enthalten ebenfalls deinen Namen und die Namen und
				E-Mail-Adressen, die du für andere eingetragen hast; auch ein dabei
				angelegtes Konto besteht zunächst weiter.{" "}
				<OpenPoint>wann wir diese Daten löschen</OpenPoint>
			</p>
			<p>
				Namen auf Tickets und die Zuordnung zu Schichten brauchen wir bis zum
				Ende des Festivals.{" "}
				<OpenPoint>wann wir sie danach anonymisieren</OpenPoint>
			</p>
			<h2>9. Wenn dich jemand beim Ticketkauf eingetragen hat</h2>
			<p>
				Wer Tickets für andere bestellt, trägt ein, für wen sie sind. Und wer
				ein Ticket hat, kann es an eine andere Person weitergeben und trägt dann
				sie ein. Deinen Vor- und Nachnamen, deine Schicht und, falls angegeben,
				deine E-Mail-Adresse haben wir dann nicht von dir, sondern von der
				Person, die das Ticket bestellt oder an dich weitergegeben hat (Art. 14
				DSGVO).
			</p>
			<p>
				Wir brauchen diese Daten für dein Ticket, den Einlass und deine Schicht.
				Rechtsgrundlage ist unser berechtigtes Interesse daran, Tickets auf die
				Personen auszustellen, die kommen, die Schichten zu organisieren und dir
				dein Ticket zu schicken (Art. 6 Abs. 1 lit. f DSGVO). Dagegen kannst du
				Widerspruch einlegen (Abschnitt 11): Schreib uns an{" "}
				<a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a> oder
				antworte auf unsere E-Mail.
			</p>
			<p>
				Mit E-Mail-Adresse schicken wir dir dein Ticket, sobald die Bestellung
				bezahlt ist oder es jemand an dich weitergibt. Es gehört dann zum Konto
				mit deiner Adresse. Gibt es noch keins, legen wir eins an: nur mit der
				Adresse und einer Sprache, ohne Namen und ohne Passwort. Ohne
				E-Mail-Adresse bleibt es in dem Konto, zu dem es bisher gehört: dem der
				Person, die bestellt hat, oder dem der Person, von der du es hast. Sie
				sieht dort deinen Namen, deine Schicht und den QR-Code, und wir können
				dir nicht selbst schreiben.
			</p>
			<p>
				Die Person, die bestellt hat, bekommt mit ihrer Bestellung auch dein
				Ticket per E-Mail, mit deinem Namen, dem QR-Code und dem Link. In ihrem
				Konto sieht sie außerdem deine E-Mail-Adresse, neben deinem Namen,
				deiner Schicht und dem QR-Code. Das gilt auch, wenn das Ticket erst
				später an dich weitergegeben wurde und sie dich nicht kennt. So sieht
				sie, an wen jedes Ticket ging, und kann eine vertippte Adresse
				korrigieren (Art. 6 Abs. 1 lit. f DSGVO). Änderst du die E-Mail-Adresse
				deines Kontos, sieht sie die neue.
			</p>
			<p>
				Außerdem sehen die Admins unseres Vereins deine Daten. Gespeichert und
				verschickt werden sie von Hetzner und Scaleway (Abschnitt 7); Mollie
				bekommt sie nicht.
			</p>
			<p>
				Wie lange wir deine Daten speichern, steht in Abschnitt 8, für dein
				Konto und unsere E-Mails in Abschnitt 7. Gibt es für die Bestellung
				keine Tickets, etwa weil sie nie bezahlt wird, schreiben wir dir nicht.{" "}
				<OpenPoint>
					wann wir deinen Namen und deine E-Mail-Adresse dann löschen
				</OpenPoint>
			</p>
		</>
	);
}

export function ShopPrivacyEn() {
	return (
		<>
			<h2>8. Orders, tickets and shifts</h2>
			<p>
				If you order tickets from us, we store your first and last name, your
				email address, what you order and at what price, an order number, and
				your order's status and times. For each ticket we store who it's for
				and, if a shift comes with it, which one. We need this to perform our
				contract with you: for your tickets, admission and the shifts (Art.
				6(1)(b) GDPR). Without these details we can't sell you tickets. Other
				people's email addresses are optional; section 9 says what we do with
				their data.
			</p>
			<p>
				If you order without being signed in and there's no account for your
				email address yet, we create one as soon as you order: with only the
				address and your language, without a name and without a password. We
				assign your orders and tickets to it (Art. 6(1)(b) GDPR).
			</p>
			<p>
				Once the order is paid, each ticket gets a random code (as a QR code)
				and a personal link that works until the festival is over. You receive
				all of your order's tickets by email. We send them as described in
				section 7; we also store which order an email belongs to.
			</p>
			<p>
				Payments are handled by Mollie B.V., Keizersgracht 126, 1015 CW
				Amsterdam, the Netherlands. From us, Mollie receives the amount, your
				order's number and its internal number, the products ordered with their
				prices, your language and the link back to your order, but neither names
				nor email addresses. You enter your payment details directly at Mollie.
				Mollie itself is the controller for processing them; you can find more
				in{" "}
				<a
					href="https://www.mollie.com/privacy"
					target="_blank"
					rel="noopener noreferrer"
				>
					Mollie's privacy policy
				</a>
				. For each payment, refund and chargeback we store its type, amount,
				status, times and its number at Mollie, for an automatic refund also the
				reason, but no card or bank details. In our account at Mollie, depending
				on the payment method, we can also see part of your card or bank details
				(Art. 6(1)(b) GDPR).
			</p>
			<p>
				If you pay by bank transfer, you transfer the money to an account of
				Mollie's. With it, Mollie receives the account holder's name, the IBAN,
				the amount and the payment reference from your bank. We email you where
				to transfer it, and a reminder a week before the deadline if no money
				has arrived yet. For this we also store the day you have to pay by (Art.
				6(1)(b) GDPR).
			</p>
			<p>
				Our association's admins see your order: names, email addresses,
				tickets, shifts, payments and whether our emails arrived. If your email
				address is wrong, they can assign the order and your tickets to another
				address. We log when an order's status changed and which admin was
				involved, so that we can trace changes (Art. 6(1)(f) GDPR).
			</p>
			<p>
				As with signing in (section 7), we also limit how often someone can
				order, start a payment, look up orders or tickets and change who a
				ticket is for, to prevent abuse. For this we count requests per IP
				address, account and order, for at most one hour. If you open a ticket
				with its code or pass it on, we also count per email address you enter
				for that (the latter only as a hash). An account can start at most three
				bank transfers a day, which we see from the payments we store. Your
				browser solves the ALTCHA computing task when you order, too (Art.
				6(1)(f) GDPR).
			</p>
			<p>
				We keep paid orders and their payments for as long as the law requires
				(Art. 6(1)(c) GDPR). <OpenPoint>how long that is</OpenPoint>
			</p>
			<p>
				Orders that never got their tickets, for example because they were never
				paid, also contain your name and the names and email addresses you
				entered for others; an account created with the order also remains for
				the time being. <OpenPoint>when we delete this data</OpenPoint>
			</p>
			<p>
				We need the names on tickets and who does which shift until the festival
				is over. <OpenPoint>when we anonymise them after that</OpenPoint>
			</p>
			<h2>9. If someone entered your details when buying tickets</h2>
			<p>
				Whoever orders tickets for others enters who they're for. And whoever
				has a ticket can pass it on to another person and then enters them. In
				that case we have your first and last name, your shift and, if given,
				your email address not from you but from the person who ordered the
				ticket or passed it on to you (Art. 14 GDPR).
			</p>
			<p>
				We need this data for your ticket, admission and your shift. The legal
				basis is our legitimate interest in issuing tickets to the people who
				come, organising the shifts and sending you your ticket (Art. 6(1)(f)
				GDPR). You can object to this (section 11): write to us at{" "}
				<a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a> or reply
				to our email.
			</p>
			<p>
				With an email address, we send you your ticket once the order is paid or
				somebody passes it on to you. It then belongs to the account with your
				address. If there's none yet, we create one: with only the address and a
				language, without a name and without a password. Without an email
				address, it stays in the account it already belongs to: that of the
				person who ordered, or that of the person you have it from. There they
				see your name, your shift and the QR code, and we can't write to you
				ourselves.
			</p>
			<p>
				The person who ordered also receives your ticket by email with their
				order, with your name, the QR code and the link. In their account they
				also see your email address, next to your name, your shift and the QR
				code. This also applies if the ticket was only passed on to you later
				and they don't know you. That way they can see who each ticket went to,
				and correct a mistyped address (Art. 6(1)(f) GDPR). If you change your
				account's email address, they see the new one.
			</p>
			<p>
				Our association's admins also see your data. It is stored and sent by
				Hetzner and Scaleway (section 7); Mollie doesn't receive it.
			</p>
			<p>
				Section 8 says how long we keep your data, section 7 how long we keep
				your account and our emails. If the order never gets its tickets, for
				example because it's never paid, we don't write to you.{" "}
				<OpenPoint>when we then delete your name and email address</OpenPoint>
			</p>
		</>
	);
}
