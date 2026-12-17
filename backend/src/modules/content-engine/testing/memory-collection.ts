/**
 * The few query operators the media library uses, over an array, so its specs
 * test what a query selects rather than that it was called. Answers both the
 * Mongoose chain (`lean().exec()`) and the driver's cursor (`toArray()`).
 */
type Doc = Record<string, any>;

const valuesAt = (doc: unknown, path: string[]): unknown[] => {
  if (path.length === 0) return Array.isArray(doc) ? [doc, ...doc] : [doc];
  if (Array.isArray(doc)) return doc.flatMap((entry) => valuesAt(entry, path));
  if (!doc || typeof doc !== 'object') return [undefined];
  return valuesAt((doc as Doc)[path[0]], path.slice(1));
};

const same = (a: unknown, b: unknown) =>
  a === b || (a != null && b != null && String(a) === String(b));

const matchesValue = (values: unknown[], wanted: any): boolean => {
  const isOperator =
    wanted &&
    typeof wanted === 'object' &&
    Object.keys(wanted).some((key) => key.startsWith('$'));
  if (!isOperator) return values.some((value) => same(value, wanted));
  return Object.entries(wanted as Doc).every(([operator, operand]) => {
    switch (operator) {
      case '$in':
        return values.some((v) => operand.some((o: unknown) => same(v, o)));
      case '$nin':
        return !values.some((v) => operand.some((o: unknown) => same(v, o)));
      case '$ne':
        return !values.some((value) => same(value, operand));
      case '$exists':
        return values.some((value) => value !== undefined) === operand;
      case '$type':
        return values.some((value) => typeof value === operand);
      default:
        throw new Error(`memoryCollection: ${operator} is not supported`);
    }
  });
};

const matches = (doc: Doc, query: Doc): boolean =>
  Object.entries(query).every(([path, wanted]) =>
    path === '$or'
      ? (wanted as Doc[]).some((branch) => matches(doc, branch))
      : matchesValue(valuesAt(doc, path.split('.')), wanted),
  );

export function memoryCollection(rows: Doc[] = []) {
  const cursor = (read: () => unknown) => {
    const chain = {
      sort: () => chain,
      limit: () => chain,
      select: () => chain,
      lean: () => chain,
      exec: async () => read(),
      toArray: async () => read(),
    };
    return chain;
  };
  const insert = async (doc: Doc) => {
    if (rows.some((row) => row.kind === doc.kind && row.name === doc.name))
      throw Object.assign(new Error('E11000 duplicate key'), { code: 11000 });
    const row = { _id: `row-${rows.length + 1}`, ...doc };
    rows.push(row);
    return { ...row, toObject: () => row };
  };
  return {
    rows,
    find: jest.fn((query: Doc = {}) =>
      cursor(() => rows.filter((row) => matches(row, query))),
    ),
    findOne: jest.fn((query: Doc = {}) =>
      cursor(() => rows.find((row) => matches(row, query)) ?? null),
    ),
    create: jest.fn(insert),
    insertOne: jest.fn(insert),
  };
}
