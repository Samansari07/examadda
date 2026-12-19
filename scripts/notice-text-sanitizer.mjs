// PostgreSQL text and JSONB values cannot contain the U+0000 code point.
// OCR/PDF extraction can legitimately emit it, so remove it recursively before persistence.
export function sanitizePostgresValue(value) {
  if (typeof value === "string") return value.replace(/\u0000/g, "");
  if (Array.isArray(value)) return value.map(sanitizePostgresValue);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, child]) => [
        sanitizePostgresValue(key),
        sanitizePostgresValue(child),
      ]),
    );
  }
  return value;
}
