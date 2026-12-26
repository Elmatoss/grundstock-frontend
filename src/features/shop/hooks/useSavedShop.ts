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
		shop ??= readShop() ?? EMPTY_SHOP;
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
			// Back can bring this page up as it was, though another one has saved an order since
			const onPageShow = ({ persisted }: PageTransitionEvent) => {
				if (!persisted) return;
				shop = readShop() ?? shop;
				listener();
			};
			listeners.add(listener);
			window.addEventListener("pageshow", onPageShow);
			return () => {
				listeners.delete(listener);
				window.removeEventListener("pageshow", onPageShow);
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
