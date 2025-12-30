function applyQueryFeatures(rows, query) {
  const page = Math.max(1, parseInt(query.page || "1", 10));
  const limit = Math.max(1, parseInt(query.limit || "10", 10));
  const q = String(query.q || "").trim().toLowerCase();

  const sortBy = query.sortBy ? String(query.sortBy) : "updated_at";
  const sortDir = String(query.sortDir || "desc").toLowerCase() === "asc" ? "asc" : "desc";

  // filters: any query param except these reserved ones
  const reserved = new Set(["page", "limit", "q", "sortBy", "sortDir"]);
  const filters = {};
  for (const [k, v] of Object.entries(query)) {
    if (!reserved.has(k) && v !== undefined && v !== "") {
      filters[k] = String(v).toLowerCase();
    }
  }

  let filtered = [...rows];

  // apply filters (exact match, but case-insensitive)
  if (Object.keys(filters).length) {
    filtered = filtered.filter((row) => {
      return Object.entries(filters).every(([k, v]) => {
        const val = row?.[k];
        if (val === undefined || val === null) return false;
        return String(val).toLowerCase() === v;
      });
    });
  }

  // apply search across all string/number fields
  if (q) {
    filtered = filtered.filter((row) => {
      return Object.values(row).some((val) => {
        if (val === undefined || val === null) return false;
        const s = String(val).toLowerCase();
        return s.includes(q);
      });
    });
  }

  // sorting
  filtered.sort((a, b) => {
    const av = a?.[sortBy];
    const bv = b?.[sortBy];

    const aStr = av === undefined || av === null ? "" : String(av);
    const bStr = bv === undefined || bv === null ? "" : String(bv);

    if (aStr < bStr) return sortDir === "asc" ? -1 : 1;
    if (aStr > bStr) return sortDir === "asc" ? 1 : -1;
    return 0;
  });

  const total = filtered.length;
  const start = (page - 1) * limit;
  const paged = filtered.slice(start, start + limit);

  return {
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    },
    data: paged
  };
}

module.exports = { applyQueryFeatures };
