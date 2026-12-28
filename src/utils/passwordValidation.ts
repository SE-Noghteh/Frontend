// Shared rules for every new password, independent of form or user role.
export const passwordRules = [
  {
    key: "length",
    label: "حداقل ۸ نویسه",
    error: "رمز عبور باید حداقل ۸ نویسه باشد.",
    check: (password: string) => Array.from(password).length >= 8,
  },
  {
    key: "upperLower",
    label: "حرف بزرگ و کوچک لاتین",
    error: "رمز عبور باید شامل حرف بزرگ و کوچک لاتین باشد.",
    check: (password: string) => /[a-z]/.test(password) && /[A-Z]/.test(password),
  },
  {
    key: "number",
    label: "حداقل یک عدد",
    error: "رمز عبور باید شامل حداقل یک عدد باشد.",
    check: (password: string) => /[0-9]/.test(password),
  },
  {
    key: "special",
    label: "حداقل یک نشانه (مثل ! یا #)",
    error: "رمز عبور باید شامل حداقل یک نشانه باشد.",
    // ASCII punctuation, excluding whitespace (e.g. !, #, _, -, +).
    check: (password: string) => /[!-/:-@\[-`{-~]/.test(password),
  },
] as const;

export function getPasswordError(password: string): string | undefined {
  return passwordRules.find((rule) => !rule.check(password))?.error;
}

// Preserve the existing parent API's 72-byte limit (UTF-8, not characters).
export const parentPasswordByteRule = {
  key: "maxBytes",
  label: "حداکثر ۷۲ بایت",
  error: "رمز عبور نباید بیشتر از ۷۲ بایت باشد.",
  check: (password: string) => new TextEncoder().encode(password).length <= 72,
} as const;

export function getParentPasswordError(password: string): string | undefined {
  return getPasswordError(password) ??
    (parentPasswordByteRule.check(password) ? undefined : parentPasswordByteRule.error);
}
