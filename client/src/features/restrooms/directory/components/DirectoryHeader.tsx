import { TitleBlock } from "../../../../components/TitleBlock";

type DirectoryHeaderProps = {
	/** Null while the first load is in flight. */
	total: number | null;
	buildingCount: number;
};

export function DirectoryHeader({
	total,
	buildingCount,
}: DirectoryHeaderProps) {
	return (
		<TitleBlock
			sheet="02"
			title="Restroom directory"
			lede="Filter by building, gender, amenities, or rating. Every listing shows the floor, stall count, and PWD access."
			meta={[
				{
					label: "Restrooms",
					value: total === null ? "—" : total,
				},
				{
					label: "Buildings",
					value: buildingCount,
				},
			]}
		/>
	);
}
