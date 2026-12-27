// The view of a list in the address (/matching/?filter=fits&sort=pay&q=designer), so that it can be shared.
export function readView(search, { flags, sorts }) {
  const p = new URLSearchParams(search), sort = p.get('sort');
  return {
    flags: [...new Set((p.get('filter') ?? '').split(','))].filter((f) => flags.includes(f)),
    sort: sorts.includes(sort) ? sort : sorts[0],
    q: (p.get('q') ?? '').trim().slice(0, 60),
  };
}

/** Returns the query string for a view. Other parameters stay. */
export function writeView(search, { flags, sort, q }, { sorts }) {
  const p = new URLSearchParams(search);
  const put = (k, v) => (v ? p.set(k, v) : p.delete(k));
  put('filter', flags.join(','));
  put('sort', sort === sorts[0] ? '' : sort);
  put('q', q);
  const s = p.toString().replace(/%2C/g, ',');
  return s && `?${s}`;
}
