import type { ComponentInstance } from "./component";

export interface KeyedListOptions<T extends object, K> {
	key(item: T): K;
	/** Mount the item into the list container and return its component instance. */
	create(item: T): ComponentInstance<T>;
}

export interface KeyedList<T> {
	update(items: readonly T[]): void;
	destroy(): void;
}

/** Owns the components it creates, reuses them by key and keeps their DOM in order. */
export function keyedList<T extends object, K>(container: HTMLElement, options: KeyedListOptions<T, K>): KeyedList<T> {
	const anchor = document.createComment("keyed-list");
	container.appendChild(anchor);
	let entries = new Map<K, ComponentInstance<T>>();
	let destroyed = false;

	return {
		update(items) {
			if (destroyed) throw new Error("keyedList: cannot update a destroyed list");
			const keys = items.map(options.key);
			if (new Set(keys).size !== keys.length) throw new Error("keyedList: duplicate key");

			const next = new Map<K, ComponentInstance<T>>();
			const created: ComponentInstance<T>[] = [];
			try {
				for (let i = 0; i < items.length; i++) {
					const existing = entries.get(keys[i]);
					const instance = existing ?? options.create(items[i]);
					if (!existing) created.push(instance);
					next.set(keys[i], instance);
				}
			} catch (error) {
				for (const instance of created) instance.destroy();
				throw error;
			}
			try {
				for (let i = 0; i < items.length; i++) {
					const existing = entries.get(keys[i]);
					if (existing) existing.update(items[i]);
				}
			} catch (error) {
				for (const instance of created) instance.destroy();
				throw error;
			}
			for (const [key, instance] of entries) if (!next.has(key)) instance.destroy();
			entries = next;

			let before: Node = anchor;
			for (let i = items.length - 1; i >= 0; i--) {
				const nodes = entries.get(keys[i])!.nodes;
				for (let j = nodes.length - 1; j >= 0; j--) {
					const node = nodes[j];
					if (node.parentNode !== container || node.nextSibling !== before) container.insertBefore(node, before);
					before = node;
				}
			}
		},
		destroy() {
			if (destroyed) return;
			destroyed = true;
			for (const instance of entries.values()) instance.destroy();
			entries.clear();
			anchor.remove();
		},
	};
}
