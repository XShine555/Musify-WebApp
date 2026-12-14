export type ItemPage<Item> = {
	items: Item[];
	pageNumber: number;
	pageSize: number;
	totalItemCount: number;
};

/** A page of a list whose endpoint reports whether another page follows instead of a page size. */
export type HasNextItemPage<Item> = {
	items: Item[];
	pageNumber: number;
	totalItemCount: number;
	hasNextPage: boolean;
};
