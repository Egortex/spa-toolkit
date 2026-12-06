import { component, keyedList, type ComponentInstance } from "@chepchik/dom-template";
import type { PageModule } from "@chepchik/spa-router";

interface BigRow {
	id: number;
	name: string;
	email: string;
	status: string;
	date: string;
}

const STATUSES = ["active", "pending", "disabled"];
const FILTER_NEEDLE = "a1"; // deliberately matches roughly ~10% of generated names below

function buildBigRows(count: number): BigRow[] {
	const rows: BigRow[] = [];
	for (let i = 0; i < count; i++) {
		rows.push({
			id: i + 1,
			name: `user-${i.toString(36)}`,
			email: `user-${i}@example.com`,
			status: STATUSES[i % STATUSES.length],
			date: new Date(2024, 0, 1 + (i % 365)).toISOString().slice(0, 10),
		});
	}
	return rows;
}

interface Refs extends Record<string, HTMLElement> {
	table: HTMLTableElement;
	tbody: HTMLTableSectionElement;
	sortButton: HTMLButtonElement;
	filterButton: HTMLButtonElement;
	clearFilterButton: HTMLButtonElement;
}

function mountRow(container: HTMLTableSectionElement, row: BigRow): ComponentInstance<BigRow> {
	const tr = document.createElement("tr");
	const cells = Array.from({ length: 5 }, () => document.createElement("td"));
	tr.append(...cells);
	container.appendChild(tr);
	let props = row;
	const update = (next: Partial<BigRow>): void => {
		props = { ...props, ...next };
		const values = [String(props.id), props.name, props.email, props.status, props.date];
		cells.forEach((cell, index) => {
			if (cell.textContent !== values[index]) cell.textContent = values[index];
		});
	};
	update(row);
	return { nodes: [tr], update, destroy: () => tr.remove() };
}

const View = component<Refs, Record<string, never>>({
	template: `
		<div>
			<button ref="sortButton" id="big-table-sort" type="button">Sort by name</button>
			<button ref="filterButton" id="big-table-filter" type="button">Filter</button>
			<button ref="clearFilterButton" id="big-table-clear-filter" type="button">Clear filter</button>
			<table ref="table" id="big-table">
				<thead><tr><th>id</th><th>name</th><th>email</th><th>status</th><th>date</th></tr></thead>
				<tbody ref="tbody"></tbody>
			</table>
		</div>
	`,
	setup({ refs, signal }) {
		const rows = buildBigRows(10_000);
		const list = keyedList(refs.tbody, {
			key: (row: BigRow) => row.id,
			create: (row) => mountRow(refs.tbody, row),
		});
		list.update(rows);

		refs.sortButton.addEventListener("click", () => {
			const sorted = [...rows].sort((a, b) => a.name.localeCompare(b.name));
			list.update(sorted);
		}, { signal });

		refs.filterButton.addEventListener("click", () => {
			const filtered = rows.filter((row) => row.name.includes(FILTER_NEEDLE));
			list.update(filtered);
		}, { signal });

		refs.clearFilterButton.addEventListener("click", () => {
			list.update(rows);
		}, { signal });

		return () => list.destroy();
	},
});

const largeTablePage: PageModule = {
	render(container) {
		const instance = View(container, {});
		return () => instance.destroy();
	},
};

export default largeTablePage;
