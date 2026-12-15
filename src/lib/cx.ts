/** Assemble des classes CSS en ignorant les valeurs fausses. */
export function cx(...c: (string | false | null | undefined)[]): string {
  return c.filter(Boolean).join(" ");
}
