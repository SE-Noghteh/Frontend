import axios from "axios";

interface ApiErrorResponse {
  message?: unknown;
}

export function getApiErrorMessage(
  error: unknown,
  fallback = "در انجام درخواست خطایی رخ داد. دوباره تلاش کن.",
): string {
  if (!axios.isAxiosError<ApiErrorResponse>(error)) {
    return fallback;
  }

  const backendMessage = error.response?.data?.message;
  if (
    typeof backendMessage === "string" &&
    backendMessage.trim()
  ) {
    return backendMessage.trim();
  }

  if (!error.response) {
    if (
      error.code === "ECONNABORTED" ||
      error.code === "ETIMEDOUT"
    ) {
      return "زمان پاسخ‌گویی سرور به پایان رسید. دوباره تلاش کن.";
    }

    return "ارتباط با سرور برقرار نشد. اتصال اینترنت را بررسی کن.";
  }

  switch (error.response.status) {
    case 400:
      return "درخواست نامعتبر است. اطلاعات واردشده را بررسی کن.";
    case 401:
      return "اطلاعات واردشده معتبر نیست یا نشست ورود منقضی شده است.";
    case 403:
      return "اجازه انجام این عملیات را نداری.";
    case 404:
      return "اطلاعات درخواستی پیدا نشد.";
    case 409:
      return "این اطلاعات با وضعیت فعلی حساب سازگار نیست.";
    case 413:
      return "حجم فایل انتخاب‌شده بیشتر از حد مجاز است.";
    case 422:
      return "اطلاعات ارسالی معتبر نیست.";
    case 429:
      return "تعداد درخواست‌ها زیاد بوده است. کمی صبر کن و دوباره تلاش کن.";
    case 500:
      return "خطای داخلی سرور رخ داده است. کمی بعد دوباره تلاش کن.";
    case 502:
    case 503:
      return "سرویس موقتاً در دسترس نیست. کمی بعد دوباره تلاش کن.";
    case 504:
      return "زمان پاسخ‌گویی سرور به پایان رسید. دوباره تلاش کن.";
    default:
      return fallback;
  }
}
