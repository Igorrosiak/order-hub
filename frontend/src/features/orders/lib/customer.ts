/**
 * The LLM may return `cliente` as `null`, empty string, or whitespace —
 * treat all of these as "absent" to avoid weak UI / blank chips.
 *
 * Note: the schema field is intentionally named `cliente` (Portuguese,
 * product vocabulary). The helper is named in English following the
 * codebase convention for utility functions.
 */
export function hasCustomer(
  cliente: string | null | undefined,
): cliente is string {
  return typeof cliente === "string" && cliente.trim().length > 0;
}
