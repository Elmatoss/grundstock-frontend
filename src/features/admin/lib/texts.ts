import type { Schemas } from "#/lib/api/client";

type LocalizedText = Schemas["LocalizedTextDto"];

/** Name and description as they're typed. */
export interface TextsInput {
	nameDe: string;
	nameEn: string;
	descriptionDe: string;
	descriptionEn: string;
}

export function textsOf(
	item: { name: LocalizedText; description: LocalizedText | null } | null,
): TextsInput {
	return {
		nameDe: item?.name.de ?? "",
		nameEn: item?.name.en ?? "",
		descriptionDe: item?.description?.de ?? "",
		descriptionEn: item?.description?.en ?? "",
	};
}

/** As the API takes them. A description in one language only is left for it to refuse. */
export function readTexts(input: TextsInput): {
	name: LocalizedText;
	description: LocalizedText | null;
} {
	const de = input.descriptionDe.trim();
	const en = input.descriptionEn.trim();
	return {
		name: { de: input.nameDe.trim(), en: input.nameEn.trim() },
		description: de === "" && en === "" ? null : { de, en },
	};
}
