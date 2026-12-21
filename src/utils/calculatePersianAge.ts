
function toEnglishDigits(value: string): string {
    return value
      .replace(/[۰-۹]/g, (digit) =>
        String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit))
      )
      .replace(/[٠-٩]/g, (digit) =>
        String("٠١٢٣٤٥٦٧٨٩".indexOf(digit))
      );
  }
  
  export function calculatePersianAge(birthDate?: string | null): number | null {
    if (!birthDate) return null;
  
    const normalizedDate = toEnglishDigits(birthDate.trim());
    const match = normalizedDate.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
  
    if (!match) return null;
  
    const birthYear = Number(match[1]);
    const birthMonth = Number(match[2]);
    const birthDay = Number(match[3]);
  
    if (
      birthYear <= 0 ||
      birthMonth < 1 ||
      birthMonth > 12 ||
      birthDay < 1 ||
      birthDay > 31 ||
      (birthMonth >= 7 && birthMonth <= 11 && birthDay > 30) ||
      (birthMonth === 12 && birthDay > 30)
    ) {
      return null;
    }
  
    const todayParts = new Intl.DateTimeFormat("en-US-u-ca-persian", {
      year: "numeric",
      month: "numeric",
      day: "numeric",
    }).formatToParts(new Date());
  
    const todayYear = Number(
      todayParts.find((part) => part.type === "year")?.value
    );
    const todayMonth = Number(
      todayParts.find((part) => part.type === "month")?.value
    );
    const todayDay = Number(
      todayParts.find((part) => part.type === "day")?.value
    );
  
    if (
      !todayYear ||
      !todayMonth ||
      !todayDay ||
      birthYear > todayYear
    ) {
      return null;
    }
  
    let age = todayYear - birthYear;
  
    if (
      todayMonth < birthMonth ||
      (todayMonth === birthMonth && todayDay < birthDay)
    ) {
      age--;
    }
  
    return age >= 0 ? age : null;
  }
  