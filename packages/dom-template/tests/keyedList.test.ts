import { describe, expect, it, vi } from "vitest";
import { component } from "../src/component";
import { keyedList } from "../src/keyedList";

describe("keyedList", () => {
	it("preserves multi-node components and cleans newly created components on failure", () => {
		const root = document.createElement("div");
		const cleanup = vi.fn();
		const Row = component<Record<string, never>, { id: number }>({
			template: "<i></i><b></b>",
			setup({ props }) { return () => cleanup(props.id); },
		});
		const list = keyedList(root, {
			key: (item: { id: number }) => item.id,
			create: (item) => { if (item.id === 3) throw new Error("failed"); return Row(root, item); },
		});
		list.update([{ id: 1 }]);
		const nodes = Array.from(root.children);
		expect(() => list.update([{ id: 1 }, { id: 2 }, { id: 3 }])).toThrow("failed");
		expect(Array.from(root.children)).toEqual(nodes);
		expect(cleanup).toHaveBeenCalledWith(2);
		list.update([{ id: 2 }, { id: 1 }]);
		expect(Array.from(root.children).slice(2)).toEqual(nodes);
		list.destroy();
	});
	it("cleans up newly created rows when an existing row fails to update", () => {
		const root = document.createElement("div");
		const cleanup = vi.fn();
		const failure = new Error("update failed");
		const Row = component<Record<string, never>, { id: number; fail?: boolean }>({
			template: "<span></span>",
			setup({ props }) { return () => cleanup(props.id); },
			onUpdate(props) { if (props.fail) throw failure; },
		});
		const list = keyedList(root, {
			key: (item: { id: number; fail?: boolean }) => item.id,
			create: (item) => Row(root, item),
		});
		list.update([{ id: 1 }]);
		const original = root.firstElementChild;

		expect(() => list.update([{ id: 1, fail: true }, { id: 2 }])).toThrow(failure);
		expect(Array.from(root.children)).toEqual([original]);
		expect(cleanup.mock.calls).toEqual([[2]]);

		list.update([{ id: 1, fail: false }, { id: 2 }]);
		expect(root.children).toHaveLength(2);
		expect(root.firstElementChild).toBe(original);
		list.destroy();
	});
	it("reuses, reorders and destroys keyed components without disturbing other nodes", () => {
		const container = document.createElement("div");
		container.innerHTML = "<p>outside</p>";
		const cleanup = vi.fn();
		const Row = component<{ label: HTMLElement }, { id: number; text: string }>({
			template: '<span ref="label"></span>',
			setup({ refs, props }) { refs.label.textContent = props.text; return () => cleanup(props.id); },
			onUpdate(props, { refs }) { refs.label.textContent = props.text; },
		});
		const list = keyedList(container, { key: (item: { id: number; text: string }) => item.id, create: (item) => Row(container, item) });
		list.update([{ id: 1, text: "A" }, { id: 2, text: "B" }]);
		const [a, b] = Array.from(container.querySelectorAll("span"));
		list.update([{ id: 2, text: "updated" }, { id: 1, text: "A" }, { id: 3, text: "C" }]);
		expect(Array.from(container.querySelectorAll("span")).slice(0, 2)).toEqual([b, a]);
		expect(b.textContent).toBe("updated");
		list.update([{ id: 2, text: "B" }]);
		expect(cleanup).toHaveBeenCalledTimes(2);
		expect(() => list.update([{ id: 2, text: "x" }, { id: 2, text: "y" }])).toThrow("duplicate key");
		expect(container.querySelector("span")).toBe(b);
		list.destroy();
		list.destroy();
		expect(cleanup).toHaveBeenCalledTimes(3);
		expect(container.innerHTML).toBe("<p>outside</p>");
		expect(() => list.update([])).toThrow("destroyed");
	});
});
