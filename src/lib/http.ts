export function parseId(v: string): number | null {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
}
export const bad = (msg: string, status = 400) => Response.json({ error: msg }, { status });
