export function toISODate(date: Date): string {
  const year = date.getFullYear();

  const month = String(
    date.getMonth() + 1,
  ).padStart(2, "0");

  const day = String(
    date.getDate(),
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function getTodayISO(): string {
  return toISODate(new Date());
}

export function isValidISODate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value
    .split("-")
    .map(Number);

  const date = new Date(year, month - 1, day);

  return toISODate(date) === value;
}

export function addDays(
  value: string,
  days: number,
): string {
  const [year, month, day] = value
    .split("-")
    .map(Number);

  const date = new Date(year, month - 1, day);

  date.setDate(date.getDate() + days);

  return toISODate(date);
}

export function validateAdDates(
  deadline: string,
  deliveryDate: string,
  isInternship = false,
) {
  const today = getTodayISO();

  const dateLabel = isInternship
    ? "تاریخ شروع دوره"
    : "مهلت تحویل";

  const errors: {
    deadline?: string;
    deliveryDate?: string;
  } = {};

  if (!deadline) {
    errors.deadline = "مهلت درخواست را انتخاب کنید";
  } else if (!isValidISODate(deadline)) {
    errors.deadline = "تاریخ واردشده معتبر نیست";
  } else if (deadline < today) {
    errors.deadline =
      "مهلت درخواست نمی‌تواند قبل از امروز باشد";
  }

  if (!deliveryDate) {
    errors.deliveryDate =
      `${dateLabel} را انتخاب کنید`;
  } else if (!isValidISODate(deliveryDate)) {
    errors.deliveryDate =
      "تاریخ واردشده معتبر نیست";
  } else if (deliveryDate < today) {
    errors.deliveryDate =
      `${dateLabel} نمی‌تواند قبل از امروز باشد`;
  } else if (
    isValidISODate(deadline) &&
    deliveryDate < deadline
  ) {
    errors.deliveryDate =
      isInternship
        ? "تاریخ شروع دوره نمی‌تواند قبل از مهلت درخواست باشد"
        : "مهلت تحویل نمی‌تواند قبل از مهلت درخواست باشد";
  }

  return errors;
}

// The application deadline, start date and delivery date may fall on the same day.
// Existing dates may be preserved when editing an already published posting.
export function validateWorkAdDates(
  deadline: string,
  startDate: string,
  deliveryDate: string,
  original?: { deadline: string; startDate: string; deliveryDate: string },
) {
  const errors: { deadline?: string; startDate?: string; deliveryDate?: string } =
    validateAdDates(deadline, deliveryDate);

  if (original && deadline === original.deadline && errors.deadline?.includes("قبل از امروز")) {
    delete errors.deadline;
  }
  if (original && deliveryDate === original.deliveryDate && errors.deliveryDate?.includes("قبل از امروز")) {
    delete errors.deliveryDate;
  }

  if (!startDate) {
    errors.startDate = "تاریخ شروع همکاری را انتخاب کنید";
  } else if (!isValidISODate(startDate)) {
    errors.startDate = "تاریخ واردشده معتبر نیست";
  } else if (startDate < getTodayISO() && startDate !== original?.startDate) {
    errors.startDate = "تاریخ شروع همکاری نمی‌تواند قبل از امروز باشد";
  } else if (isValidISODate(deadline) && startDate < deadline) {
    errors.startDate = "تاریخ شروع همکاری نمی‌تواند قبل از مهلت درخواست باشد";
  }

  if (isValidISODate(startDate) && isValidISODate(deliveryDate) && deliveryDate < startDate) {
    errors.deliveryDate = "مهلت تحویل نمی‌تواند قبل از تاریخ شروع همکاری باشد";
  }
  // Check ordering even when an unchanged past date was allowed above.
  if (!errors.deliveryDate && isValidISODate(deadline) && isValidISODate(deliveryDate) && deliveryDate < deadline) {
    errors.deliveryDate = "مهلت تحویل نمی‌تواند قبل از مهلت درخواست باشد";
  }
  return errors;
}