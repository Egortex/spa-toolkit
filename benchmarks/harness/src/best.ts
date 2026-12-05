/** Compare the rounded numbers shown in the report; missing values cannot win. */
export function bestValue(values: (number | undefined)[]): number | undefined {
	const available = values.filter((value): value is number => value !== undefined && Number.isFinite(value))
		.map((value) => Number(value.toFixed(1)));
	return available.length ? Math.min(...available) : undefined;
}
