import { site } from "#/lib/site";
import { m } from "#/paraglide/messages";
import { getLocale } from "#/paraglide/runtime";
import { LegalLayout } from "./LegalLayout";

// Static per-locale drafts; move to CMS portable text later (docs/PLAN.md §5).
export function DatenschutzPage() {
	return (
		<LegalLayout title={m.legal_datenschutz_title()}>
			{getLocale() === "en" ? <PrivacyEn /> : <PrivacyDe />}
		</LegalLayout>
	);
}

function PrivacyDe() {
	return (
		<>
			<h2>1. Verantwortlicher</h2>
			<p>
				Neues Brett e.V.
				<br />
				Bischof-Konrad-Str. 23
				<br />
				93051 Regensburg
				<br />
				E-Mail: <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>
			</p>
			<h2>2. Hosting und Server-Logdateien</h2>
			<p>
				Diese Website wird bei Cloudflare gehostet (Cloudflare Germany GmbH,
				Rosental 7, 80331 München, bzw. Cloudflare, Inc., USA). Beim Aufruf der
				Website verarbeitet Cloudflare technisch notwendige Daten wie
				IP-Adresse, Datum und Uhrzeit des Zugriffs, aufgerufene Seite und
				Browser-Informationen, um die Website auszuliefern und vor Angriffen zu
				schützen. Rechtsgrundlage ist unser berechtigtes Interesse an einem
				sicheren und performanten Betrieb (Art. 6 Abs. 1 lit. f DSGVO). Soweit
				Daten in die USA übertragen werden, stützt sich Cloudflare auf
				EU-Standardvertragsklauseln und das EU-US Data Privacy Framework.
			</p>
			<h2>3. Kein Tracking, nur funktionale Cookies</h2>
			<p>
				Diese Website erstellt keine Nutzungsprofile und setzt keine
				Tracking-Cookies. Zur anonymen Reichweitenmessung nutzen wir Cloudflare
				Web Analytics — ein cookiefreies Verfahren, das keine personenbezogenen
				Daten speichert, keine Nutzer:innen über Websites hinweg verfolgt und
				keine Einwilligung erfordert.
			</p>
			<p>
				Zur Sprachwahl wertet die Website die Spracheinstellung deines Browsers
				(Accept-Language-Header) aus, ohne sie zu speichern. Wenn du die Sprache
				über den Sprachumschalter wechselst, speichert dein Browser diese
				Auswahl in einem rein funktionalen Cookie (PARAGLIDE_LOCALE,
				Speicherdauer ca. 400 Tage). Es enthält nur das Sprachkürzel und dient
				ausschließlich dazu, dir die Website in der gewählten Sprache anzuzeigen
				(§ 25 Abs. 2 Nr. 2 TDDDG, Art. 6 Abs. 1 lit. f DSGVO).
			</p>
			<p>
				Wenn du dich in dein Konto einloggst, kommt ein zweites funktionales
				Cookie hinzu, das Anmelde-Cookie (siehe Abschnitt 7).
			</p>
			<p>
				Im Ticketshop merkt sich dein Browser in diesem Tab (sessionStorage),
				was du ausgesucht und eingetragen hast: Tickets, Schichten, Namen und
				E-Mail-Adressen, nach einer Bestellung auch den Zugang zu deiner
				Reservierung. So geht beim Neuladen oder auf anderen Seiten nichts
				verloren. Diese Daten bleiben auf deinem Gerät und enden in der Regel,
				wenn du den Tab schließt. Zu uns kommen deine Angaben erst, wenn du
				bestellst (§ 25 Abs. 2 Nr. 2 TDDDG, Art. 6 Abs. 1 lit. b DSGVO).
			</p>
			<h2>4. Bilder-CDN (Sanity)</h2>
			<p>
				Bilder auf dieser Website (z.&nbsp;B. Artist-Fotos) liefern wir über das
				Content Delivery Network von Sanity aus (Sanity Inc., San Francisco,
				USA; cdn.sanity.io). Beim Laden eines Bildes erhält Sanity technisch
				bedingt deine IP-Adresse. Rechtsgrundlage ist unser berechtigtes
				Interesse an einer schnellen und zuverlässigen Auslieferung der Inhalte
				(Art. 6 Abs. 1 lit. f DSGVO). Soweit dabei Daten in die USA übertragen
				werden, stützt sich Sanity auf EU-Standardvertragsklauseln.
			</p>
			<h2>5. YouTube-Video (Zwei-Klick-Lösung)</h2>
			<p>
				Auf der Startseite binden wir ein Video über YouTube ein. Das Video wird
				erst geladen, wenn du aktiv auf „Abspielen“ klickst — vorher wird keine
				Verbindung zu YouTube aufgebaut. Mit dem Klick werden Daten (u.&nbsp;a.
				deine IP-Adresse) an Google Ireland Limited bzw. Google LLC (USA)
				übertragen. Wir nutzen den erweiterten Datenschutzmodus
				(youtube-nocookie.com). Rechtsgrundlage ist deine Einwilligung durch den
				Klick (Art. 6 Abs. 1 lit. a DSGVO). Weitere Informationen findest du in
				der{" "}
				<a
					href="https://policies.google.com/privacy"
					target="_blank"
					rel="noopener noreferrer"
				>
					Datenschutzerklärung von Google
				</a>
				.
			</p>
			<h2>6. Externe Links</h2>
			<p>
				Tickets verkaufen wir über Eventfrog, Helfer-Schichten organisieren wir
				über Airtable-Formulare. Beide sind eigenständige Angebote Dritter mit
				eigenen Datenschutzerklärungen; beim Klick auf die entsprechenden Links
				verlässt du unsere Website.
			</p>
			<h2>7. Konto</h2>
			<p>
				Ein Konto bei uns ist freiwillig: Du brauchst es nicht, um das Festival
				zu besuchen. Wenn du eins anlegst, speichern wir deine E-Mail-Adresse,
				deinen Vor- und Nachnamen, die Sprache, in der wir dir schreiben, und
				dein Passwort – nur als nicht umkehrbaren Hash (Argon2id), nie im
				Klartext. Zu jeder Anmeldung (Sitzung) speichern wir die Kennung deines
				Browsers (User-Agent) und wann die Sitzung begann und zuletzt genutzt
				wurde, damit du sie beenden kannst. Rechtsgrundlage ist die
				Bereitstellung des Kontos, das du bei uns anlegst (Art. 6 Abs. 1 lit. b
				DSGVO).
			</p>
			<p>
				Solange du angemeldet bist, setzt unser Server
				(api.grundstock-festival.de) ein Anmelde-Cookie (__Host-gs_session). Es
				enthält nur eine zufällige Kennung, ist für Skripte nicht lesbar und
				gilt 30 Tage ab der letzten Nutzung; beim Abmelden endet es sofort. Ohne
				dieses Cookie kann dich die Website nicht angemeldet halten (§ 25 Abs. 2
				Nr. 2 TDDDG).
			</p>
			<p>
				Zum Schutz vor Missbrauch begrenzen wir, wie oft man sich anmelden oder
				E-Mails anfordern kann. Dafür zählen wir Anfragen je IP-Adresse und je
				E-Mail-Adresse (diese nur als Hash) auf unserem Server, höchstens eine
				Stunde lang; mit deinem Konto verknüpft speichern wir keine IP-Adresse.
				Bei der Registrierung löst dein Browser außerdem eine kleine
				Rechenaufgabe (ALTCHA), die Bots fernhält – ohne Drittanbieter und ohne
				Cookies. Rechtsgrundlage ist unser berechtigtes Interesse an einem
				sicheren Betrieb (Art. 6 Abs. 1 lit. f DSGVO).
			</p>
			<p>
				Deine Kontodaten sehen nur du und die Admins unseres Vereins in der
				Kontoverwaltung. Unsere Server-Protokolle enthalten nur die interne
				Nummer deines Kontos, weder Namen noch E-Mail-Adresse.
			</p>
			<p>
				Unser Server und seine Datenbank laufen bei der Hetzner Online GmbH,
				Industriestr. 25, 91710 Gunzenhausen, in Deutschland. Jede Nacht legen
				wir eine verschlüsselte Sicherungskopie der Datenbank ebenfalls bei
				Hetzner ab, in einem Rechenzentrum in Finnland. E-Mails (etwa
				Anmeldelinks) verschicken wir über Scaleway SAS, 8 rue de la Ville
				l’Evêque, 75008 Paris, Frankreich; Scaleway erhält dafür deine
				E-Mail-Adresse und den Inhalt der E-Mail. Beide verarbeiten die Daten in
				unserem Auftrag und nur in der EU; mit beiden haben wir einen Vertrag
				zur Auftragsverarbeitung geschlossen (Art. 28 DSGVO).
			</p>
			<p>
				Deine Kontodaten speichern wir, solange es dein Konto gibt. Sitzungen
				enden nach 30 Tagen ohne Nutzung, beim Abmelden oder wenn du dich
				überall abmeldest; Links aus unseren E-Mails gelten 15 Minuten bis 24
				Stunden. Abgelaufene Sitzungen und Links löschen wir täglich.
			</p>
			<p>
				Du kannst dein Konto jederzeit selbst löschen (unter „Konto“, mit deinem
				Passwort). Dann löschen wir deinen Namen, deine E-Mail-Adresse, dein
				Passwort und alle Sitzungen und Links. Übrig bleibt nur eine interne
				Nummer ohne Bezug zu deiner Person, auf die sich spätere Datensätze wie
				Bestellungen beziehen können, und ein Protokoll, wann sich Rollen
				geändert haben – ebenfalls ohne personenbezogene Daten. In unseren
				Sicherungskopien bleiben die gelöschten Daten noch bis zu zwölf Monate
				erhalten, bis die jeweilige Kopie planmäßig gelöscht wird.
			</p>
			<p>
				Damit wir Rückfragen zu E-Mails beantworten können, die nicht angekommen
				sind, bewahren wir Empfängeradresse, Art und Zeitpunkt jeder E-Mail 90
				Tage lang auf (Art. 6 Abs. 1 lit. f DSGVO). Löschst du dein Konto,
				löschen wir die E-Mails an deine Adresse sofort. Links und andere
				Inhalte der E-Mail löschen wir nach dem Versand.
			</p>
			<h2>8. Kontakt per E-Mail</h2>
			<p>
				Wenn du uns per E-Mail kontaktierst, verarbeiten wir deine Angaben zur
				Beantwortung der Anfrage (Art. 6 Abs. 1 lit. b bzw. f DSGVO). Die Daten
				löschen wir, sobald sie für diesen Zweck nicht mehr erforderlich sind.
			</p>
			<h2>9. Deine Rechte</h2>
			<p>
				Du hast das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung (Art. 16),
				Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18),
				Datenübertragbarkeit (Art. 20) und Widerspruch gegen Verarbeitungen auf
				Grundlage berechtigter Interessen (Art. 21). Außerdem kannst du dich bei
				einer Datenschutz-Aufsichtsbehörde beschweren — in Bayern ist das das
				Bayerische Landesamt für Datenschutzaufsicht (BayLDA), Ansbach.
			</p>
			<p>Stand: Dezember 2026</p>
		</>
	);
}

function PrivacyEn() {
	return (
		<>
			<h2>1. Controller</h2>
			<p>
				Neues Brett e.V.
				<br />
				Bischof-Konrad-Str. 23
				<br />
				93051 Regensburg, Germany
				<br />
				Email: <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>
			</p>
			<h2>2. Hosting and server log files</h2>
			<p>
				This website is hosted by Cloudflare (Cloudflare Germany GmbH, Rosental
				7, 80331 Munich, and Cloudflare, Inc., USA). When you visit the website,
				Cloudflare processes technically necessary data such as your IP address,
				date and time of access, the page requested and browser information in
				order to deliver the website and protect it against attacks. The legal
				basis is our legitimate interest in secure and performant operation
				(Art. 6(1)(f) GDPR). Where data is transferred to the USA, Cloudflare
				relies on EU standard contractual clauses and the EU-US Data Privacy
				Framework.
			</p>
			<h2>3. No tracking, only functional cookies</h2>
			<p>
				This website does not create usage profiles and does not set tracking
				cookies. For anonymous reach measurement we use Cloudflare Web Analytics
				— a cookie-free method that stores no personal data, does not track
				users across websites and requires no consent.
			</p>
			<p>
				To choose a language, the website evaluates your browser's language
				setting (Accept-Language header) without storing it. If you change the
				language via the language switcher, your browser stores this choice in a
				purely functional cookie (PARAGLIDE_LOCALE, retained for about 400
				days). It contains only the language code and serves exclusively to show
				you the website in your chosen language (Section 25(2)(2) TDDDG, Art.
				6(1)(f) GDPR).
			</p>
			<p>
				When you sign in to your account, a second functional cookie is added,
				the sign-in cookie (see section 7).
			</p>
			<p>
				In the ticket shop, your browser remembers in this tab (sessionStorage)
				what you have chosen and typed: tickets, shifts, names and email
				addresses, and after an order also the access to your reservation. That
				way nothing is lost when you reload or visit other pages. This data
				stays on your device and usually ends when you close the tab. We only
				receive what you typed when you order (Section 25(2)(2) TDDDG, Art.
				6(1)(b) GDPR).
			</p>
			<h2>4. Image CDN (Sanity)</h2>
			<p>
				Images on this website (e.g. artist photos) are delivered via the
				content delivery network of Sanity (Sanity Inc., San Francisco, USA;
				cdn.sanity.io). When an image is loaded, Sanity technically receives
				your IP address. The legal basis is our legitimate interest in fast and
				reliable delivery of content (Art. 6(1)(f) GDPR). Where data is
				transferred to the USA, Sanity relies on EU standard contractual
				clauses.
			</p>
			<h2>5. YouTube video (two-click solution)</h2>
			<p>
				On the homepage we embed a video via YouTube. The video is only loaded
				once you actively click "Play" — before that, no connection to YouTube
				is established. With the click, data (including your IP address) is
				transferred to Google Ireland Limited or Google LLC (USA). We use the
				extended privacy mode (youtube-nocookie.com). The legal basis is your
				consent given by the click (Art. 6(1)(a) GDPR). You can find more
				information in{" "}
				<a
					href="https://policies.google.com/privacy"
					target="_blank"
					rel="noopener noreferrer"
				>
					Google's privacy policy
				</a>
				.
			</p>
			<h2>6. External links</h2>
			<p>
				We sell tickets via Eventfrog and organise helper shifts via Airtable
				forms. Both are independent third-party services with their own privacy
				policies; clicking the corresponding links takes you off our website.
			</p>
			<h2>7. Account</h2>
			<p>
				An account with us is optional: you don't need one to come to the
				festival. If you create one, we store your email address, your first and
				last name, the language we write to you in, and your password – only as
				an irreversible hash (Argon2id), never in plain text. For each sign-in
				(session) we store your browser's identifier (user agent) and when the
				session started and was last used, so that you can end it. The legal
				basis is providing the account you create with us (Art. 6(1)(b) GDPR).
			</p>
			<p>
				While you are signed in, our server (api.grundstock-festival.de) sets a
				sign-in cookie (__Host-gs_session). It contains only a random
				identifier, can't be read by scripts and lasts 30 days from its last
				use; signing out ends it at once. Without this cookie the website can't
				keep you signed in (Section 25(2)(2) TDDDG).
			</p>
			<p>
				To prevent abuse, we limit how often someone can sign in or request
				emails. For this we count requests per IP address and per email address
				(the latter only as a hash) on our server, for at most one hour; we
				store no IP address linked to your account. When you register, your
				browser also solves a small computing task (ALTCHA) that keeps bots out
				– without any third party and without cookies. The legal basis is our
				legitimate interest in secure operation (Art. 6(1)(f) GDPR).
			</p>
			<p>
				Only you and our association's admins, in the account administration,
				see your account data. Our server logs contain only your account's
				internal number, neither your name nor your email address.
			</p>
			<p>
				Our server and its database run at Hetzner Online GmbH, Industriestr.
				25, 91710 Gunzenhausen, Germany. Each night we store an encrypted backup
				of the database, also at Hetzner, in a data centre in Finland. We send
				emails (such as sign-in links) via Scaleway SAS, 8 rue de la Ville
				l’Evêque, 75008 Paris, France; Scaleway receives your email address and
				the email's content for this. Both process the data on our behalf and
				only within the EU; we have concluded a data processing agreement with
				each of them (Art. 28 GDPR).
			</p>
			<p>
				We keep your account data for as long as your account exists. Sessions
				end after 30 days without use, when you sign out, or when you sign out
				everywhere; links in our emails work for 15 minutes to 24 hours. We
				delete expired sessions and links daily.
			</p>
			<p>
				You can delete your account yourself at any time (under "Account", with
				your password). We then delete your name, email address, password and
				all sessions and links. All that remains is an internal number with no
				link to you, which later records such as orders can refer to, and a log
				of when roles changed – also without personal data. In our backups the
				deleted data remains for up to twelve months, until the backup in
				question is deleted on schedule.
			</p>
			<p>
				So that we can answer questions about emails that didn't arrive, we keep
				the recipient address, type and time of each email for 90 days (Art.
				6(1)(f) GDPR). If you delete your account, we delete the emails to your
				address at once. Links and other content of the email are deleted once
				it has been sent.
			</p>
			<h2>8. Contact by email</h2>
			<p>
				If you contact us by email, we process your details to answer your
				enquiry (Art. 6(1)(b) or (f) GDPR). We delete the data as soon as it is
				no longer required for this purpose.
			</p>
			<h2>9. Your rights</h2>
			<p>
				You have the right of access (Art. 15 GDPR), rectification (Art. 16),
				erasure (Art. 17), restriction of processing (Art. 18), data portability
				(Art. 20) and objection to processing based on legitimate interests
				(Art. 21). You can also lodge a complaint with a data protection
				supervisory authority — in Bavaria this is the Bavarian State Office for
				Data Protection Supervision (BayLDA), Ansbach.
			</p>
			<p>Last updated: December 2026</p>
		</>
	);
}
