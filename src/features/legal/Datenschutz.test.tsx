import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

type PageLocale = "de" | "en";

async function open(mode: string, locale: PageLocale) {
	vi.stubEnv("MODE", mode);
	vi.resetModules();
	const { overwriteGetLocale } = await import("#/paraglide/runtime");
	overwriteGetLocale(() => locale);
	const { DatenschutzPage } = await import("./Datenschutz");
	const { container } = render(<DatenschutzPage />);
	const text = (container.textContent ?? "").replace(/\s+/g, " ");
	const headings = [...container.querySelectorAll("h2")].map(
		(heading) => heading.textContent ?? "",
	);
	// Not "Section 25(2)(2) TDDDG"
	const numbers = [...text.matchAll(/(?:Abschnitt|section) (\d+)\b(?!\()/gi)]
		.map(([, number]) => Number(number))
		.sort((a, b) => a - b);
	return {
		text,
		headings,
		// What the page's "Abschnitt 7" and the like lead to
		referenced: [...new Set(numbers)].map((number) => headings[number - 1]),
		openPoints: container.querySelectorAll("mark").length,
	};
}

const upTo = (last: number) => Array.from({ length: last }, (_, i) => i + 1);

const REFERENCED = {
	de: {
		hosting: "2. Hosting und Server-Logdateien",
		account: "7. Konto",
		orders: "8. Bestellungen, Tickets und Schichten",
		holders: "9. Wenn dich jemand beim Ticketkauf eingetragen hat",
		rights: "11. Deine Rechte",
	},
	en: {
		hosting: "2. Hosting and server log files",
		account: "7. Account",
		orders: "8. Orders, tickets and shifts",
		holders: "9. If someone entered your details when buying tickets",
		rights: "11. Your rights",
	},
};

describe.each<PageLocale>(["de", "en"])("DatenschutzPage in %s", (locale) => {
	const { hosting, account, orders, holders, rights } = REFERENCED[locale];

	afterEach(() => {
		cleanup();
		vi.unstubAllEnvs();
		vi.resetModules();
	});

	it("says nothing of our shop while that's off", async () => {
		const page = await open("without-shop", locale);
		expect(page.text).not.toMatch(
			/Mollie|Ticketshop|ticket shop|Art\. 14 |Eventfrog|Airtable/,
		);
		expect(page.headings.map(Number.parseFloat)).toEqual(upTo(9));
		expect(page.referenced).toEqual([hosting, account]);
	});

	it("says what our shop does with a buyer's and the holders' data", async () => {
		const page = await open("staging", locale);
		expect(page.text).toContain("Mollie B.V.");
		expect(page.text).toMatch(/\(Art\. 14 (DSGVO|GDPR)\)/);
		expect(page.text).toMatch(/Ticketshop|ticket shop/);
		expect(page.text).not.toMatch(/Eventfrog|Airtable/);
		expect(page.headings.map(Number.parseFloat)).toEqual(upTo(11));
		expect(page.referenced).toEqual([
			hosting,
			account,
			orders,
			holders,
			rights,
		]);
	});

	it("says what a bank transfer tells Mollie, and that we email about it", async () => {
		const { text } = await open("staging", locale);
		expect(text).toMatch(/per Überweisung|by bank transfer/);
		expect(text).toMatch(/IBAN/);
		expect(text).toMatch(/eine Erinnerung|a reminder/);
		expect(text).toMatch(/höchstens drei am Tag|at most three bank transfers/);
	});

	it("says that the buyer sees a holder's address, also a new holder's", async () => {
		const buyerSees =
			/In ihrem Konto sieht sie außerdem deine E-Mail-Adresse|In their account they also see your email address/;
		const alsoLater =
			/auch, wenn das Ticket erst später an dich weitergegeben wurde|also applies if the ticket was only passed on to you later/;
		// Section 7 says who sees an account's data
		const exception =
			/Deine E-Mail-Adresse sieht außerdem, wer ein Ticket bestellt hat|Whoever ordered a ticket that is now yours also sees your email address/;
		const { text } = await open("staging", locale);
		expect(text).toMatch(buyerSees);
		expect(text).toMatch(alsoLater);
		expect(text).toMatch(exception);
		cleanup();
		expect((await open("without-shop", locale)).text).not.toMatch(exception);
	});

	it("says who entered a holder's details, and that addresses are counted", async () => {
		const { text } = await open("staging", locale);
		expect(text).toMatch(
			/das Ticket bestellt oder an dich weitergegeben hat|who ordered the ticket or passed it on to you/,
		);
		expect(text).toMatch(
			/auch je E-Mail-Adresse, die du dabei angibst|also count per email address you enter/,
		);
	});

	it("says that names outlive a deleted account only where we sell tickets", async () => {
		const stays = /Namen darauf bleiben|names on them remain/;
		expect((await open("without-shop", locale)).text).not.toMatch(stays);
		cleanup();
		expect((await open("staging", locale)).text).toMatch(stays);
	});

	// Fails once presale opens the shop in production with a period still undecided
	it("shows nobody in production an open point", async () => {
		expect((await open("production", locale)).openPoints).toBe(0);
	});
});
