/**
 * Parses the plan summary line from `tofu plan` stdout output.
 *
 * Matches lines like:
 *   "Plan: 1 to add, 2 to change, 1 to destroy."
 *   "Plan: 3 to add."
 *
 * @param output - Raw stdout from `tofu plan`.
 * @returns The matched summary string, or `null` if not found.
 */
export function parsePlanSummary(output: string): string | null {
  const match = output.match(/Plan: [^\n]+/);
  return match ? match[0] : null;
}
