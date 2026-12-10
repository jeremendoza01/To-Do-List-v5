const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

export function parsePagination(queryParams = {}) {
    const parsedPage = Number.parseInt(queryParams.page, 10);
    const parsedLimit = Number.parseInt(queryParams.limit, 10);

    const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : DEFAULT_PAGE;
    const limit = Number.isFinite(parsedLimit) && parsedLimit > 0
        ? Math.min(parsedLimit, MAX_LIMIT)
        : DEFAULT_LIMIT;
    const offset = (page - 1) * limit;

    return { page, limit, offset };
}

export function buildPaginationMeta({ page, limit, total }) {
    const safeTotal = Number(total) || 0;
    const totalPages = safeTotal === 0 ? 0 : Math.ceil(safeTotal / limit);

    return {
        page,
        limit,
        total: safeTotal,
        totalPages,
    };
}
