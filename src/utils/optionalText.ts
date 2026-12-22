export function optionalText(value: unknown): string | undefined {
  return typeof value === "string" ? value.trim() || undefined : undefined;
}

export function textList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  const items = new Set<string>();
  for (const item of value) {
    const text = optionalText(item);
    if (text) items.add(text);
  }
  return [...items];
}
