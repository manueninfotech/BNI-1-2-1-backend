/**
 * Strip ASCII C0/DEL/C1 control characters (including null bytes `\u0000`
 * from Excel/CSV imports that break Postgres jsonb/text writes) and trim.
 */
export function stripControlChars(value: unknown): string {
  return String(value ?? "").replace(/[\u0000-\u001F\u007F-\u009F]/g, "").trim();
}
