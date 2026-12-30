import { beforeEach, expect, it } from "vitest";
import { overwriteGetLocale } from "#/paraglide/runtime";
import { mailLabel } from "./labels";

beforeEach(() => overwriteGetLocale(() => "de"));

// The API types them as text only, so nothing else would notice a typo
it.each([
	["order-confirmation", "Bestätigung mit allen Tickets"],
	["ticket-holder", "Tickets für eine andere Person"],
	["invitation", "Einladung"],
	["payment-refunded", "Nachricht über eine Erstattung"],
	["transfer-reserved", "Bankdaten für die Überweisung"],
	["transfer-reminder", "Erinnerung an die Überweisung"],
	["transfer-ended", "Nachricht: Überweisung abgelaufen oder storniert"],
	["verify-email", "Link zum Bestätigen eines Kontos"],
	["account-exists", "Hinweis: Es gibt schon ein Konto"],
	["magic-link", "Anmeldelink"],
	["reset-password", "Link für ein neues Passwort"],
	["email-change", "Link zum Bestätigen einer neuen Adresse"],
	["email-changed", "Hinweis: Adresse geändert"],
	["password-changed", "Hinweis: Passwort geändert"],
	["payment-sync-failed", "An die Orga: Zahlung prüfen"],
	["refund-failed", "An die Orga: Erstattung prüfen"],
	["payment-returned", "An die Orga: Rückbuchung oder Erstattung"],
	["mail-undelivered", "An die Orga: Mail nicht angekommen"],
	["test", "Testmail"],
])("names the mail %s", (template, label) => {
	expect(mailLabel(template)).toBe(label);
});
