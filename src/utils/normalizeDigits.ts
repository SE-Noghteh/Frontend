const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/**
 * Converts Persian and Arabic-Indic digits to ASCII digits.
 * Accepts nullable values used by API and form models.
 */
export function normalizeDigits(
  value: string | number | null | undefined,
): string {
  if (value === null || value === undefined) return "";

  return String(value).replace(/[۰-۹٠-٩]/g, (character) => {
    const persianIndex = PERSIAN_DIGITS.indexOf(character);
    if (persianIndex >= 0) return String(persianIndex);

    const arabicIndex = ARABIC_DIGITS.indexOf(character);
    return arabicIndex >= 0 ? String(arabicIndex) : character;
  });
}

export function normalizePhone(value: string): string {
  return normalizeDigits(value).replace(/\D/g, "").slice(0, 11);
}

export function normalizeInvitationCode(value: string): string {
  return normalizeDigits(value).trim();
}
