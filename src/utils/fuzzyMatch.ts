/**
 * Lightweight fuzzy-matching helpers shared between the delivery zone search
 * and the product search. The goal is simple: tolerate typos and accent/case
 * differences so users always get useful suggestions instead of an empty
 * state.
 */

export const normalizeFuzzy = (value?: string | null) =>
  (value || "")
    .toString()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const v0 = new Array(b.length + 1);
  const v1 = new Array(b.length + 1);
  for (let i = 0; i <= b.length; i++) v0[i] = i;
  for (let i = 0; i < a.length; i++) {
    v1[0] = i + 1;
    for (let j = 0; j < b.length; j++) {
      const cost = a[i] === b[j] ? 0 : 1;
      v1[j + 1] = Math.min(v1[j] + 1, v0[j + 1] + 1, v0[j] + cost);
    }
    for (let j = 0; j <= b.length; j++) v0[j] = v1[j];
  }
  return v1[b.length];
}

/** Tolerance scaled to token length: 1 typo ≤5 chars, 2 ≤8, 3 otherwise. */
export const typoTolerance = (len: number) => (len <= 4 ? 1 : len <= 7 ? 2 : 3);

/**
 * Returns true if every word in `query` either appears in `text` or matches
 * a word with at most `typoTolerance(token.length)` edits. Allows users with
 * typos to still find matching items.
 */
export function fuzzyContains(text: string, query: string): boolean {
  const t = normalizeFuzzy(text);
  const q = normalizeFuzzy(query);
  if (!q) return true;
  if (t.includes(q)) return true;
  const tokens = q.split(" ").filter(Boolean);
  const words = t.split(" ").filter(Boolean);
  return tokens.every((tok) => {
    if (tok.length < 2) return true;
    if (t.includes(tok)) return true;
    const tol = typoTolerance(tok.length);
    return words.some((w) => {
      if (Math.abs(w.length - tok.length) > tol) return false;
      return levenshtein(w, tok) <= tol;
    });
  });
}

/** Best edit distance between query tokens and text tokens (lower = closer). */
export function fuzzyDistance(text: string, query: string): number {
  const t = normalizeFuzzy(text);
  const q = normalizeFuzzy(query);
  if (!q || !t) return 999;
  if (t === q) return 0;
  if (t.includes(q)) return 1;
  const tokens = q.split(" ").filter(Boolean);
  const words = t.split(" ").filter(Boolean);
  let total = 0;
  for (const tok of tokens) {
    let best = Infinity;
    for (const w of words) {
      const d = levenshtein(w, tok);
      if (d < best) best = d;
    }
    total += best === Infinity ? tok.length : best;
  }
  return total;
}