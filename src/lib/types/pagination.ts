export type ItemPage<Item> = {
	items: Item[];
	pageNumber: number;
	pageSize: number;
	totalItemCount: number;
};
