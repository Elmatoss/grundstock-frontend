import { site } from "#/lib/site";
import { m } from "#/paraglide/messages";
import { getLocale } from "#/paraglide/runtime";
import { ShopPrivacyDe, ShopPrivacyEn } from "./DatenschutzShop";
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
				keine Einwilligung erfordert. Öffnest du einen persönlichen Link aus
				unseren E-Mails, laden wir es nicht.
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
				In diesem Tab merkt sich dein Browser außerdem (sessionStorage), wie
				weit du auf unseren Seiten gescrollt hast, damit du beim Zurückgehen an
				derselben Stelle landest, und ob er eine Seite nach einem Fehler schon
				neu geladen hat. Bei Admins unseres Vereins kommen angefangene
				Schichtpläne und die Nummern erneut verschickter E-Mails hinzu. Diese
				Daten bleiben auf deinem Gerät und enden in der Regel, wenn du den Tab
				schließt (§ 25 Abs. 2 Nr. 2 TDDDG).
			</p>
			{site.hasShop && (
				<p>
					Im Ticketshop merkt sich dein Browser ebenso, was du ausgesucht und
					eingetragen hast: Tickets, Schichten, Namen und E-Mail-Adressen, nach
					einer Bestellung auch den Zugang zu deiner Reservierung. So geht beim
					Neuladen oder auf anderen Seiten nichts verloren. Zu uns kommen deine
					Angaben erst, wenn du bestellst (§ 25 Abs. 2 Nr. 2 TDDDG, Art. 6 Abs.
					1 lit. b DSGVO).
				</p>
			)}
			<h2>4. Inhalte und Bilder (Sanity)</h2>
			<p>
				Bilder und Inhalte dieser Website (z.&nbsp;B. Artist-Fotos und das
				Programm) liefern wir über das Content Delivery Network von Sanity aus
				(Sanity Inc., San Francisco, USA; cdn.sanity.io und apicdn.sanity.io).
				Beim Laden erhält Sanity technisch bedingt deine IP-Adresse.
				Rechtsgrundlage ist unser berechtigtes Interesse an einer schnellen und
				zuverlässigen Auslieferung der Inhalte (Art. 6 Abs. 1 lit. f DSGVO).
				Soweit dabei Daten in die USA übertragen werden, stützt sich Sanity auf
				EU-Standardvertragsklauseln.
			</p>
			<h2>5. YouTube-Videos (Zwei-Klick-Lösung)</h2>
			<p>
				Auf der Startseite und im Archiv binden wir Videos über YouTube ein. Ein
				Video wird erst geladen, wenn du aktiv auf „Abspielen“ klickst — vorher
				wird keine Verbindung zu YouTube aufgebaut. Mit dem Klick werden Daten
				(u.&nbsp;a. deine IP-Adresse) an Google Ireland Limited bzw. Google LLC
				(USA) übertragen. Wir nutzen den erweiterten Datenschutzmodus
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
				Unsere Website verlinkt auf eigenständige Angebote Dritter mit eigenen
				Datenschutzerklärungen, zum Beispiel Instagram. Beim Klick auf einen
				solchen Link verlässt du unsere Website.
			</p>
			<h2>7. Konto</h2>
			<p>
				{site.hasShop
					? "Eine Registrierung bei uns ist freiwillig. Für Bestellungen und Tickets legen wir auch ohne sie ein Konto an (Abschnitt 8)."
					: "Ein Konto bei uns ist freiwillig: Du brauchst es nicht, um das Festival zu besuchen."}{" "}
				Wenn du dich registrierst, speichern wir deine E-Mail-Adresse, deinen
				Vor- und Nachnamen, die Sprache, in der wir dir schreiben, und dein
				Passwort – nur als nicht umkehrbaren Hash (Argon2id), nie im Klartext.
				Zu jeder Anmeldung (Sitzung) speichern wir die Kennung deines Browsers
				(User-Agent) und wann die Sitzung begann und zuletzt verlängert wurde.
				Rechtsgrundlage ist die Bereitstellung des Kontos, das du bei uns
				anlegst (Art. 6 Abs. 1 lit. b DSGVO).
			</p>
			<p>
				Solange du angemeldet bist, setzt unser Server
				(api.grundstock-festival.de) ein Anmelde-Cookie (__Host-gs_session). Es
				enthält nur eine zufällige Kennung, ist für Skripte nicht lesbar und
				gilt 30 Tage und verlängert sich, solange du die Website nutzt; beim
				Abmelden endet es sofort. Ohne dieses Cookie kann dich die Website nicht
				angemeldet halten (§ 25 Abs. 2 Nr. 2 TDDDG).
			</p>
			<p>
				Zum Schutz vor Missbrauch begrenzen wir, wie oft man sich anmelden oder
				E-Mails anfordern kann. Dafür zählen wir Anfragen je IP-Adresse, je
				Konto und je E-Mail-Adresse (diese nur als Hash), beim Anmelden auch je
				IP- und E-Mail-Adresse zusammen, auf unserem Server und höchstens eine
				Stunde lang. In deinem Konto speichern wir keine IP-Adresse. Bei der
				Registrierung löst dein Browser außerdem eine kleine Rechenaufgabe
				(ALTCHA), die Bots fernhält – ohne Drittanbieter und ohne Cookies.
				Rechtsgrundlage ist unser berechtigtes Interesse an einem sicheren
				Betrieb (Art. 6 Abs. 1 lit. f DSGVO).
			</p>
			<p>
				Deine Kontodaten sehen nur du und die Admins unseres Vereins in der
				Kontoverwaltung.{" "}
				{site.hasShop &&
					"Deine E-Mail-Adresse sieht außerdem, wer ein Ticket bestellt hat, das jetzt dir gehört (Abschnitt 9)."}{" "}
				Unser Server protokolliert Anfragen nur mit internen Nummern, etwa der
				deines Kontos, ohne Namen und E-Mail-Adresse. Bei Fehlern können
				einzelne Einträge zusätzlich deine IP-Adresse, die aufgerufene Adresse
				oder deine E-Mail-Adresse enthalten. Alte Einträge werden laufend
				überschrieben.
			</p>
			<p>
				Unser Server und seine Datenbank laufen bei der Hetzner Online GmbH,
				Industriestr. 25, 91710 Gunzenhausen, in Deutschland. Jede Nacht legen
				wir eine verschlüsselte Sicherungskopie der Datenbank ebenfalls bei
				Hetzner ab, in einem Rechenzentrum in Finnland. Was wir löschen, bleibt
				in diesen Kopien noch bis zu zwölf Monate erhalten, bis die jeweilige
				Kopie planmäßig gelöscht wird. E-Mails (etwa Anmeldelinks) verschicken
				wir über Scaleway SAS, 8 rue de la Ville l’Evêque, 75008 Paris,
				Frankreich; Scaleway erhält dafür deine E-Mail-Adresse und den Inhalt
				der E-Mail. Beide verarbeiten die Daten in unserem Auftrag und nur in
				der EU; mit beiden haben wir einen Vertrag zur Auftragsverarbeitung
				geschlossen (Art. 28 DSGVO).
			</p>
			<p>
				Deine Kontodaten speichern wir, solange es dein Konto gibt, auch wenn du
				die Registrierung nicht abschließt. Sitzungen enden spätestens 30 Tage
				nach der letzten Nutzung, beim Abmelden oder wenn du dich überall
				abmeldest; Links, mit denen du dich anmeldest oder etwas bestätigst,
				gelten 15 Minuten bis 24 Stunden. Abgelaufene Sitzungen und solche Links
				löschen wir täglich.
			</p>
			<p>
				Du kannst dein Konto jederzeit selbst löschen (unter „Konto“, mit deinem
				Passwort; hast du noch keins, legst du es zuerst über „Passwort
				vergessen“ fest). Dann löschen wir deinen Namen, deine E-Mail-Adresse,
				dein Passwort und alle Sitzungen und Anmeldelinks. Übrig bleiben ein
				Eintrag mit einer internen Nummer, Sprache, Rolle und Zeitpunkten, auf
				den sich andere Datensätze wie Bestellungen beziehen können, und ein
				Protokoll, wann sich Rollen geändert haben – beides ohne Namen und
				E-Mail-Adresse.
			</p>
			{site.hasShop && (
				<p>
					Deine Bestellungen, Tickets und Schichten löschen wir mit dem Konto
					nicht: Die Namen darauf bleiben gespeichert, und die Tickets gelten
					weiter. Auch deine E-Mail-Adresse bleibt gespeichert, wenn dich jemand
					damit in einer Bestellung eingetragen hat, für die es keine Tickets
					gab (Abschnitt 8).
				</p>
			)}
			<p>
				Damit wir Rückfragen zu E-Mails beantworten und Zustellprobleme beheben
				können, bewahren wir zu jeder E-Mail 90 Tage lang Empfängeradresse,
				Sprache, Art und Zeitpunkt auf, ob und wann sie angekommen ist und,
				falls nicht, was der Mailserver dazu gemeldet hat (Art. 6 Abs. 1 lit. f
				DSGVO). Ob eine E-Mail angekommen ist, erfahren wir von Scaleway. Ist
				eine Adresse nicht erreichbar, setzt Scaleway sie auf eine Sperrliste:
				zuerst für eine Woche, dann für einen Monat, danach dauerhaft, auch wenn
				du dein Konto löschst. Diese Angaben sehen auch die Admins unseres
				Vereins, den Inhalt der E-Mails nicht.
			</p>
			<p>
				Links und andere Inhalte einer E-Mail löschen wir, sobald sie verschickt
				ist; schlägt das endgültig fehl, nach sieben Tagen. Löschst du dein
				Konto, löschen wir die E-Mails an deine aktuelle Adresse sofort, die an
				eine frühere nach den 90 Tagen.
			</p>
			{site.hasShop && <ShopPrivacyDe />}
			<h2>{site.hasShop ? 10 : 8}. Kontakt per E-Mail</h2>
			<p>
				Wenn du uns per E-Mail kontaktierst oder auf eine unserer E-Mails
				antwortest, verarbeiten wir deine Angaben zur Beantwortung der Anfrage
				(Art. 6 Abs. 1 lit. b bzw. f DSGVO). Die Daten löschen wir, sobald sie
				für diesen Zweck nicht mehr erforderlich sind.
			</p>
			<p>
				Antworten auf unsere E-Mails gehen an info@grundstock-festival.de. Diese
				Adresse leitet Cloudflare (Abschnitt 2) an unser Postfach weiter. Unsere
				Postfächer liegen bei Microsoft (Outlook): Microsoft Ireland Operations
				Limited, One Microsoft Place, South County Business Park, Leopardstown,
				Dublin 18, Irland. Soweit dabei Daten in die USA übertragen werden,
				stützt sich Microsoft auf das EU-US Data Privacy Framework und
				EU-Standardvertragsklauseln.
			</p>
			<h2>{site.hasShop ? 11 : 9}. Deine Rechte</h2>
			<p>
				Du hast das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung (Art. 16),
				Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18),
				Datenübertragbarkeit (Art. 20) und Widerspruch gegen Verarbeitungen auf
				Grundlage berechtigter Interessen (Art. 21). Eine Einwilligung kannst du
				jederzeit für die Zukunft widerrufen (Art. 7 Abs. 3). Außerdem kannst du
				dich bei einer Datenschutz-Aufsichtsbehörde beschweren — in Bayern ist
				das das Bayerische Landesamt für Datenschutzaufsicht (BayLDA), Ansbach.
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
				users across websites and requires no consent. If you open a personal
				link from one of our emails, we don't load it.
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
				In this tab, your browser also remembers (sessionStorage) how far you
				have scrolled on our pages, so that going back takes you to the same
				place, and whether it has already reloaded a page after an error. For
				our association's admins, unfinished shift plans and the numbers of
				emails sent again are added. This data stays on your device and usually
				ends when you close the tab (Section 25(2)(2) TDDDG).
			</p>
			{site.hasShop && (
				<p>
					In the ticket shop, your browser also remembers what you have chosen
					and typed: tickets, shifts, names and email addresses, and after an
					order also the access to your reservation. That way nothing is lost
					when you reload or visit other pages. We only receive what you typed
					when you order (Section 25(2)(2) TDDDG, Art. 6(1)(b) GDPR).
				</p>
			)}
			<h2>4. Content and images (Sanity)</h2>
			<p>
				Images and content on this website (e.g. artist photos and the
				programme) are delivered via the content delivery network of Sanity
				(Sanity Inc., San Francisco, USA; cdn.sanity.io and apicdn.sanity.io).
				When they are loaded, Sanity technically receives your IP address. The
				legal basis is our legitimate interest in fast and reliable delivery of
				content (Art. 6(1)(f) GDPR). Where data is transferred to the USA,
				Sanity relies on EU standard contractual clauses.
			</p>
			<h2>5. YouTube videos (two-click solution)</h2>
			<p>
				On the homepage and in the archive we embed videos via YouTube. A video
				is only loaded once you actively click "Play" — before that, no
				connection to YouTube is established. With the click, data (including
				your IP address) is transferred to Google Ireland Limited or Google LLC
				(USA). We use the extended privacy mode (youtube-nocookie.com). The
				legal basis is your consent given by the click (Art. 6(1)(a) GDPR). You
				can find more information in{" "}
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
				Our website links to independent third-party services with their own
				privacy policies, for example Instagram. Clicking such a link takes you
				off our website.
			</p>
			<h2>7. Account</h2>
			<p>
				{site.hasShop
					? "Registering with us is optional. For orders and tickets we create an account even if you don't register (section 8)."
					: "An account with us is optional: you don't need one to come to the festival."}{" "}
				If you register, we store your email address, your first and last name,
				the language we write to you in, and your password – only as an
				irreversible hash (Argon2id), never in plain text. For each sign-in
				(session) we store your browser's identifier (user agent) and when the
				session started and was last extended. The legal basis is providing the
				account you create with us (Art. 6(1)(b) GDPR).
			</p>
			<p>
				While you are signed in, our server (api.grundstock-festival.de) sets a
				sign-in cookie (__Host-gs_session). It contains only a random
				identifier, can't be read by scripts, lasts 30 days and is extended for
				as long as you use the website; signing out ends it at once. Without
				this cookie the website can't keep you signed in (Section 25(2)(2)
				TDDDG).
			</p>
			<p>
				To prevent abuse, we limit how often someone can sign in or request
				emails. For this we count requests per IP address, per account and per
				email address (the latter only as a hash), when signing in also per IP
				and email address together, on our server and for at most one hour. We
				store no IP address in your account. When you register, your browser
				also solves a small computing task (ALTCHA) that keeps bots out –
				without any third party and without cookies. The legal basis is our
				legitimate interest in secure operation (Art. 6(1)(f) GDPR).
			</p>
			<p>
				Only you and our association's admins, in the account administration,
				see your account data.{" "}
				{site.hasShop &&
					"Whoever ordered a ticket that is now yours also sees your email address (section 9)."}{" "}
				Our server logs requests with internal numbers only, such as your
				account's, without your name or email address. If an error occurs,
				single entries can also contain your IP address, the address requested
				or your email address. Old entries are continuously overwritten.
			</p>
			<p>
				Our server and its database run at Hetzner Online GmbH, Industriestr.
				25, 91710 Gunzenhausen, Germany. Each night we store an encrypted backup
				of the database, also at Hetzner, in a data centre in Finland. What we
				delete remains in these backups for up to twelve months, until the
				backup in question is deleted on schedule. We send emails (such as
				sign-in links) via Scaleway SAS, 8 rue de la Ville l’Evêque, 75008
				Paris, France; Scaleway receives your email address and the email's
				content for this. Both process the data on our behalf and only within
				the EU; we have concluded a data processing agreement with each of them
				(Art. 28 GDPR).
			</p>
			<p>
				We keep your account data for as long as your account exists, even if
				you don't complete the registration. Sessions end no later than 30 days
				after their last use, when you sign out, or when you sign out
				everywhere; links that sign you in or confirm something work for 15
				minutes to 24 hours. We delete expired sessions and such links daily.
			</p>
			<p>
				You can delete your account yourself at any time (under "Account", with
				your password; if you have none yet, you first set one via "Forgot your
				password?"). We then delete your name, email address, password and all
				sessions and sign-in links. What remains is an entry with an internal
				number, language, role and times, which other records such as orders can
				refer to, and a log of when roles changed – both without a name or email
				address.
			</p>
			{site.hasShop && (
				<p>
					We don't delete your orders, tickets and shifts along with the
					account: the names on them remain stored, and the tickets stay valid.
					Your email address also remains stored if someone entered it in an
					order that never got its tickets (section 8).
				</p>
			)}
			<p>
				So that we can answer questions about emails and fix delivery problems,
				we keep for 90 days, for each email, the recipient address, language,
				type and time, whether and when it arrived and, if it didn't, what the
				mail server reported (Art. 6(1)(f) GDPR). Scaleway tells us whether an
				email arrived. If an address can't be reached, Scaleway puts it on a
				blocklist: first for a week, then for a month, after that permanently,
				even if you delete your account. Our association's admins also see these
				details, but not the emails' content.
			</p>
			<p>
				Links and other content of an email are deleted once it has been sent;
				if sending fails for good, after seven days. If you delete your account,
				we delete the emails to your current address at once, and those to an
				earlier one after the 90 days.
			</p>
			{site.hasShop && <ShopPrivacyEn />}
			<h2>{site.hasShop ? 10 : 8}. Contact by email</h2>
			<p>
				If you contact us by email or reply to one of our emails, we process
				your details to answer your enquiry (Art. 6(1)(b) or (f) GDPR). We
				delete the data as soon as it is no longer required for this purpose.
			</p>
			<p>
				Replies to our emails go to info@grundstock-festival.de. Cloudflare
				(section 2) forwards that address to our mailbox. Our mailboxes are
				hosted by Microsoft (Outlook): Microsoft Ireland Operations Limited, One
				Microsoft Place, South County Business Park, Leopardstown, Dublin 18,
				Ireland. Where data is transferred to the USA, Microsoft relies on the
				EU-US Data Privacy Framework and EU standard contractual clauses.
			</p>
			<h2>{site.hasShop ? 11 : 9}. Your rights</h2>
			<p>
				You have the right of access (Art. 15 GDPR), rectification (Art. 16),
				erasure (Art. 17), restriction of processing (Art. 18), data portability
				(Art. 20) and objection to processing based on legitimate interests
				(Art. 21). You can withdraw consent at any time for the future (Art.
				7(3)). You can also lodge a complaint with a data protection supervisory
				authority — in Bavaria this is the Bavarian State Office for Data
				Protection Supervision (BayLDA), Ansbach.
			</p>
			<p>Last updated: December 2026</p>
		</>
	);
}
