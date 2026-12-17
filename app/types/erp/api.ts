export type PageResult<T> = {
    data: T[];
    total: number;
    page: number;
    perPage: number;
};

export type CrudFilters = Record<
    string,
    string | number | boolean | null | undefined
>;
