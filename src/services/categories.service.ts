import { stripControlChars } from "../domain/sanitizeLabel.js";
import { ApiError } from "../middleware/errors.js";
import { readSetting, writeSetting } from "../repositories/settings.repo.js";

/**
 * Business categories, managed from the admin panel and read live by the app.
 *
 * Stored in the `businessCategories` settings row (`categories: string[]`).
 * Every edit is audited with the before/after list.
 */

const KEY = "businessCategories";
const MAX_CATEGORY_LENGTH = 100;

const capitalizeFirst = (value: string) => value.charAt(0).toLocaleUpperCase() + value.slice(1);

/** Clean + de-dupe (case-insensitively), sort A–Z, pin "Other" last. Strips control/null chars. */
function normalize(list: unknown): string[] {
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const e of list) {
    const clean = stripControlChars(e);
    if (!clean || clean.length > MAX_CATEGORY_LENGTH) continue;
    const s = capitalizeFirst(clean);
    const k = s.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(s);
  }
  out.sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
  const oi = out.findIndex((c) => c.toLowerCase() === "other");
  if (oi >= 0) out.push(out.splice(oi, 1)[0]);
  return out;
}

export async function listCategories(): Promise<string[]> {
  return normalize((await readSetting(KEY)).categories);
}

/** Replace the whole list (the primary admin edit). */
export async function setCategories(list: unknown): Promise<string[]> {
  const cleaned = normalize(list);
  if (cleaned.length === 0) {
    throw ApiError.badRequest("The category list cannot be empty.");
  }
  await writeSetting(KEY, { categories: cleaned });
  return cleaned;
}

export async function addCategory(name: unknown): Promise<string[]> {
  const raw = stripControlChars(name);
  if (!raw) throw ApiError.badRequest("Category name is required.");
  if (raw.length > MAX_CATEGORY_LENGTH) {
    throw ApiError.badRequest(`Category name is too long (max ${MAX_CATEGORY_LENGTH} characters).`);
  }
  const n = capitalizeFirst(raw);
  const current = await listCategories();
  if (current.some((c) => c.toLowerCase() === n.toLowerCase())) {
    throw ApiError.conflict(`"${n}" is already a category.`);
  }
  return setCategories([...current, n]);
}

export async function removeCategory(name: unknown): Promise<string[]> {
  const n = stripControlChars(name).toLowerCase();
  if (!n) throw ApiError.badRequest("Category name is required.");
  const current = await listCategories();
  const next = current.filter((c) => c.toLowerCase() !== n);
  if (next.length === current.length) {
    throw ApiError.notFound(`"${name}" is not a category.`);
  }
  return setCategories(next);
}
