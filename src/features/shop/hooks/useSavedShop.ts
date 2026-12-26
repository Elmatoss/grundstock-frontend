import { useState, useSyncExternalStore } from "react";
import {
	EMPTY_SHOP,
	readShop,
	type SavedShop,
	writeShop,
} from "../lib/savedShop";

function createStore() {
	let shop: SavedShop | null = null;
	const listeners = new Set<() => void>();
	const get = () => {
		shop ??= readShop();
		return shop;
	};
	return {
		get,
		/** Saved right away, even if the page that asks for it is gone by then. */
		update: (change: Partial<SavedShop>) => {
			shop = { ...get(), ...change };
			writeShop(shop);
			for (const listener of listeners) listener();
		},
		subscribe: (listener: () => void) => {
			listeners.add(listener);
			return () => {
				listeners.delete(listener);
			};
		},
	};
}

/** The shop as this tab keeps it; empty on the server and while hydrating. */
export function useSavedShop() {
	const [store] = useState(createStore);
	const saved = useSyncExternalStore(
		store.subscribe,
		store.get,
		() => EMPTY_SHOP,
	);
	return { saved, getSaved: store.get, update: store.update };
}
