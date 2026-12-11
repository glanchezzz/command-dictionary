export const PAGE_SIZE = 20;

export function paginate(records, requestedPage = 1, pageSize = PAGE_SIZE) {
  if (!Number.isInteger(pageSize) || pageSize < 1) throw new Error('Invalid page size.');
  const total = records.length;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.max(1, Math.min(pages, Number.isInteger(requestedPage) ? requestedPage : 1));
  const offset = (page - 1) * pageSize;
  return {
    items: records.slice(offset, offset + pageSize), page, pages, total,
    from: total ? offset + 1 : 0, to: Math.min(offset + pageSize, total),
    hasPrevious: page > 1, hasNext: page < pages,
  };
}
