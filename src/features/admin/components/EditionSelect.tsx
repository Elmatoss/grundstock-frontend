import { useId } from "react";
import { NativeSelect } from "#/components/ui/native-select";
import { m } from "#/paraglide/messages";
import type { Edition } from "../api/editions";

interface EditionSelectProps {
	editions: readonly Edition[];
	value: Edition;
	onPick: (year: number) => void;
}

export function EditionSelect({ editions, value, onPick }: EditionSelectProps) {
	const id = useId();
	return (
		<div className="flex flex-col gap-1.5">
			<label htmlFor={id} className="text-sm font-semibold text-moon">
				{m.admin_edition()}
			</label>
			<NativeSelect
				id={id}
				value={value.year}
				onChange={({ target }) => onPick(Number(target.value))}
			>
				{editions.map(({ id: editionId, year, publishedAt }) => (
					<option key={editionId} value={year}>
						{publishedAt ? year : m.admin_edition_hidden_option({ year })}
					</option>
				))}
			</NativeSelect>
		</div>
	);
}
