import { monitorFetch } from "@/monitoring/api";

import { getRoleToken, checkSessionToken, expireSession } from "@/services/api/session";
import { redirectToErrorPage } from "@/services/api/errorInterceptors";
import { getEmployerSessionReview } from "@/services/Auth/employerAuthService";
import { postingPayload, type DraftInput, type DraftReview } from "./workDraftApi";

export type PostingKind = "work" | "internship";
export type PostingInput = DraftInput;
export type PostingReview = DraftReview;

export interface PublicationQuote {
  wallet_balance_toman: number;
  fee_toman: number;
  balance_after_toman: number | null;
  can_pay: boolean;
}

export interface PublicationResult {
  id: number;
  status: "published" | string;
  fee_toman?: number;
  balance_after_toman?: number;
  published_at?: string;
}

export interface PostingAttachment {
  name: string;
  content_type: string;
  size: number;
  url: string;
}
export interface EmployerPostingSummary {
  id: number;
  opportunity_type: PostingKind;
  title: string;
  status: string;
  apply_deadline?: string;
  start_date?: string;
  created_at: string;
  published_at?: string;
  updated_at?: string;
}

export interface EmployerPostingPage {
  data: EmployerPostingSummary[];
  limit: number;
  offset: number;
  total: number;
}

export class PostingApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly fieldMessages: Record<string, string> = {},
  ) {
    super(message);
    this.name = "PostingApiError";
  }
}

/**
 * The main employer login stores its token in localStorage. The create-ad
 * fallback login stores a separate, employer-only session in sessionStorage.
 * Both existing authentication paths are accepted without changing either.
 */
export function getEmployerAccessToken(): string | null {
  return getRoleToken("employer");
}

function requireToken(token?: string): string {
  const resolved = token || getEmployerAccessToken();
  if (!resolved) throw new PostingApiError(401, "ابتدا با حساب کارفرما وارد شوید.");
  return resolved;
}

async function request<T>(
  path: string,
  token: string,
  init: RequestInit = {},
): Promise<T> {
  if (!checkSessionToken("employer", token)) throw new PostingApiError(401, "نشست ورود معتبر نیست؛ دوباره وارد شوید.");
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  headers.set("Authorization", `Bearer ${token}`);
  if (init.body && !(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  const response = await monitorFetch(`/v1${path}`, {
    ...init,
    headers,
    credentials: "omit",
    cache: "no-store",
    signal: init.signal ?? AbortSignal.timeout(30000),
  });

  redirectToErrorPage(response.status);

  if (response.status === 401) expireSession("employer", token);
  if (response.status === 204) return undefined as T;

  const payload = await response.json().catch(() => null) as
    | { message?: unknown; detail?: unknown; error?: unknown; messages?: unknown }
    | null;

  if (!response.ok) {
    const message = [payload?.message, payload?.detail, payload?.error]
      .find((value): value is string => typeof value === "string");
    const fields = payload?.messages;
    const fieldMessages = fields && typeof fields === "object"
      ? Object.fromEntries(Object.entries(fields).filter((entry): entry is [string, string] => typeof entry[1] === "string"))
      : {};
    throw new PostingApiError(response.status, message ?? `HTTP ${response.status}`, fieldMessages);
  }

  return payload as T;
}

export function postingApiErrorMessage(error: unknown): string {
  if (error instanceof PostingApiError) {
    const messages: Record<number, string> = {
      400: "اطلاعات آگهی معتبر نیست.",
      401: "نشست ورود معتبر نیست؛ دوباره وارد حساب کارفرما شوید.",
      402: "موجودی کیف پول برای انتشار کافی نیست.",
      403: "حساب کارفرما هنوز مجوز انتشار یا ویرایش آگهی را ندارد.",
      404: "آگهی موردنظر پیدا نشد یا متعلق به این حساب نیست.",
      409: "مهلت درخواست گذشته است یا کلید تکرار درخواست با اطلاعات دیگری استفاده شده است.",
      413: "حجم پیوست‌ها بیش از حد مجاز است.",
      429: "تعداد درخواست‌ها بیش از حد مجاز است.",
      500: "خطای داخلی سرور.",
      503: "سرویس ذخیره‌سازی پیوست موقتاً در دسترس نیست.",
    };
    const prefix = messages[error.status] ?? "درخواست به سرور ناموفق بود.";
    const details = [...new Set([error.message, ...Object.values(error.fieldMessages)])]
      .filter(message => message !== prefix && message !== `HTTP ${error.status}`);
    return [`${prefix} (${error.status})`, ...details].join(" — ");
  }

  if (error instanceof TypeError || (error instanceof Error && ["TimeoutError", "AbortError"].includes(error.name))) {
    return "ارتباط با سرور برقرار نشد یا زمان درخواست به پایان رسید.";
  }
  return error instanceof Error ? error.message : "خطای غیرمنتظره.";
}

export async function getPublicationQuote(token?: string): Promise<PublicationQuote> {
  const result = await request<PublicationQuote>(
    "/employer/posting-publication",
    requireToken(token),
  );
  if (
    !result ||
    !Number.isSafeInteger(result.wallet_balance_toman) ||
    !Number.isSafeInteger(result.fee_toman) ||
    typeof result.can_pay !== "boolean"
  ) {
    throw new Error("ساختار پاسخ هزینه انتشار با قرارداد API مطابقت ندارد.");
  }
  return result;
}

/** Save the server draft before the paid publication; attachments belong to the draft. */
export async function saveWorkPostingDraft(input:PostingInput, files:File[], token?:string, existingId?:number){
  if(input.details.opportunity_type!=="work")throw new Error("نوع آگهی معتبر نیست.");
  const authToken=requireToken(token);
  if(existingId){
    await updatePosting("work",existingId,input,authToken);
    await replacePostingAttachments(existingId,files,authToken);
    return existingId;
  }
  const body=new FormData();
  body.append("posting",JSON.stringify(postingPayload(input)));
  files.forEach(f=>body.append("attachments",f,f.name));
  const result=await request<{id:number;status:string}>("/employer/job-postings/drafts",authToken,{method:"POST",body});
  if(!Number.isSafeInteger(result?.id)||result.id<1||result.status!=="draft")throw new Error("پاسخ پیش‌نویس معتبر نیست.");
  return result.id;
}
export async function publishWorkDraft(id:number,token?:string){
  const r=await request<PublicationResult>(postingPath("work",id)+"/publish",requireToken(token),{method:"POST"});
  if(r?.id!==id||r.status!=="published")throw new Error("پاسخ انتشار آگهی معتبر نیست.");
  return r;
}
export async function validateInternshipPublication(input: PostingInput, token?: string) {
  await request<unknown>("/employer/internship-postings/preview", requireToken(token), {
    method: "POST",
    body: JSON.stringify(postingPayload(input)),
  });
}

export async function publishPosting(
  input: PostingInput,
  idempotencyKey: string,
  token?: string,
): Promise<PublicationResult> {
  if (!idempotencyKey || idempotencyKey.length > 128) {
    throw new Error("کلید یکتای انتشار معتبر نیست.");
  }
  const authToken = requireToken(token);
  const review = await getEmployerSessionReview(authToken);
  if (review.status !== "approved") {
    throw new PostingApiError(403, "حساب کارفرما هنوز مورد تأیید مدیر نیست.");
  }
  if(input.details.opportunity_type==="work")throw new Error("آگهی کاری باید ابتدا به صورت پیش‌نویس ذخیره شود.");
  const result = await request<PublicationResult>(
    "/employer/internship-postings",
    authToken,
    {
      method: "POST",
      headers: { "Idempotency-Key": idempotencyKey },
      body: JSON.stringify(postingPayload(input)),
    },
  );

  if (
    !result ||
    !Number.isSafeInteger(result.id) ||
    result.id < 1 ||
    result.status !== "published"
  ) {
    throw new Error("پاسخ انتشار آگهی معتبر نیست. پیش از تلاش مجدد، وضعیت آگهی را با پشتیبانی بررسی کنید.");
  }
  return result;
}

function postingPath(kind: PostingKind, id: number): string {
  if (!Number.isSafeInteger(id) || id < 1) throw new Error("شناسه آگهی معتبر نیست.");
  const collection = kind === "work" ? "job-postings" : "internship-postings";
  return `/employer/${collection}/${id}`;
}

export async function getPosting(
  kind: PostingKind,
  id: number,
  token?: string,
): Promise<PostingReview> {
  const result = await request<PostingReview>(postingPath(kind, id), requireToken(token));
  const responseKind = (result?.details as { opportunity_type?: string } | undefined)?.opportunity_type;
  if (
    !result ||
    result.id !== id ||
    typeof result.title !== "string" ||
    !result.details ||
    (responseKind !== undefined && responseKind !== kind) ||
    typeof result.status !== "string"
  ) {
    throw new Error("ساختار پاسخ جزئیات آگهی با قرارداد API مطابقت ندارد.");
  }
  return {
    ...result,
    description: typeof result.description === "string" ? result.description : "",
    details: { ...result.details, opportunity_type: kind } as DraftInput["details"],
    attachments: Array.isArray(result.attachments) ? result.attachments : [],
  };
}

/** The route contains only an ID, so resolve the posting kind from the API. */
export async function getPostingById(
  id: number,
  token?: string,
  kindHint?: PostingKind,
): Promise<PostingReview> {
  if (kindHint) return getPosting(kindHint, id, token);
  try {
    return await getPosting("work", id, token);
  } catch (error) {
    if (error instanceof PostingApiError && error.status === 404) {
      return getPosting("internship", id, token);
    }
    throw error;
  }
}

export async function updatePosting(
  kind: PostingKind,
  id: number,
  input: PostingInput,
  token?: string,
): Promise<void> {
  if (input.details.opportunity_type !== kind) {
    throw new Error("نوع آگهی منتشرشده قابل تغییر نیست.");
  }
  await request<void>(postingPath(kind, id), requireToken(token), {
    method: "PUT",
    body: JSON.stringify(postingPayload(input)),
  });
}
export async function deletePosting(
  kind: PostingKind,
  id: number,
  token?: string,
): Promise<void> {
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new Error("شناسه آگهی معتبر نیست.");
  }

  await request<void>(
    postingPath(kind, id),
    requireToken(token),
    {
      method: "DELETE",
    },
  );
}

export async function replacePostingAttachments(
  id: number,
  files: File[],
  token?: string,
): Promise<void> {
  if (files.length > 5) throw new Error("حداکثر پنج پیوست مجاز است.");
  const body = new FormData();
  for (const file of files) {
    const extension = file.name.split(".").pop()?.toLowerCase();
    const mime = extension === "pdf"
      ? "application/pdf"
      : extension === "png"
        ? "image/png"
        : extension === "jpg" || extension === "jpeg"
          ? "image/jpeg"
          : "";
    if (!mime || file.size <= 0 || file.size > 10 * 1024 * 1024) {
      throw new Error(`فایل «${file.name}» باید PDF، PNG یا JPEG و حداکثر ۱۰ مگابایت باشد.`);
    }
    const uploadFile = file.type === mime ? file : new Blob([file], { type: mime });
    body.append("attachments", uploadFile, file.name);
  }
  await request<void>(
    `/employer/job-postings/${id}/attachments`,
    requireToken(token),
    { method: "PUT", body },
  );
}

export function postingAttachmentUrl(value: string): string {
  const url = new URL(value);
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) {
    throw new Error("آدرس دریافت پیوست معتبر نیست.");
  }
  return url.href;
}

export class PostingAttachmentDownloadError extends Error {
  constructor(message: string, public readonly status?: number) {
    super(message);
    this.name = "PostingAttachmentDownloadError";
  }
}

export async function downloadPostingAttachments(
  attachments: PostingAttachment[],
): Promise<File[]> {
  return Promise.all(attachments.map(async (attachment) => {
    const url = postingAttachmentUrl(attachment.url);
    // Signed URLs authorize the download; never forward the employer's bearer token.
    let response: Response;
    let blob: Blob;
    try {
      response = await monitorFetch(url, { cache: "no-store", credentials: "omit", signal: AbortSignal.timeout(15000) });
      if (!response.ok) throw new PostingAttachmentDownloadError(`دریافت فایل «${attachment.name}» ناموفق بود (HTTP ${response.status}).`, response.status);
      blob = await response.blob();
    } catch (error) {
      if (error instanceof PostingAttachmentDownloadError) throw error;
      const timeout = error instanceof Error && ["TimeoutError", "AbortError"].includes(error.name);
      throw new PostingAttachmentDownloadError(timeout
        ? `زمان دریافت فایل «${attachment.name}» به پایان رسید.`
        : `مرورگر نتوانست فایل «${attachment.name}» را دریافت کند. اتصال سرور فایل یا مجوز CORS را بررسی کنید.`);
    }
    if (!blob.size || blob.size > 10 * 1024 * 1024 || (attachment.size > 0 && blob.size !== attachment.size)) {
      throw new Error(`حجم فایل «${attachment.name}» با اطلاعات سرور مطابقت ندارد.`);
    }
    if (/^(text\/html|application\/json)(?:;|$)/i.test(blob.type)) throw new Error(`محتوای فایل «${attachment.name}» معتبر نیست.`);
    const extension = attachment.name.split(".").pop()?.toLowerCase();
    const expectedType = extension === "pdf"
      ? "application/pdf"
      : extension === "png"
        ? "image/png"
        : extension === "jpg" || extension === "jpeg"
          ? "image/jpeg"
          : "application/octet-stream";
    const allowedTypes = ["application/pdf", "image/png", "image/jpeg"];
    const type = allowedTypes.includes(attachment.content_type)
      ? attachment.content_type
      : expectedType || blob.type;
    return new File([blob], attachment.name, { type });
  }));
}


export async function getEmployerPostings(
  token?: string,
): Promise<EmployerPostingSummary[]> {
  const authToken = requireToken(token);
  const limit = 100;
  let offset = 0;

  const allPostings: EmployerPostingSummary[] = [];

  while (true) {
    const page = await request<EmployerPostingPage>(
      `/employer/postings?limit=${limit}&offset=${offset}`,
      authToken,
    );

    if (
      !page ||
      !Array.isArray(page.data) ||
      !Number.isSafeInteger(page.total) ||
      page.total < 0
    ) {
      throw new Error("ساختار فهرست آگهی‌ها معتبر نیست.");
    }

    const valid = page.data.every(
      item =>
        Number.isSafeInteger(item.id) &&
        item.id > 0 &&
        typeof item.title === "string" &&
        (item.opportunity_type === "work" ||
          item.opportunity_type === "internship") &&
        typeof item.status === "string",
    );

    if (!valid) {
      throw new Error("اطلاعات یکی از آگهی‌های دریافتی معتبر نیست.");
    }

    allPostings.push(...page.data);

    if (page.data.length === 0) break;

    offset += page.data.length;

    if (offset >= page.total) break;
  }

  return allPostings;
}

export async function topUpEmployerWallet(amount: number, idempotencyKey: string, token?: string) {
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new Error("مبلغ شارژ باید عدد صحیح مثبت باشد.");
  }
  const result = await request<{ balance_after_toman: number }>(
    "/employer/finance/top-ups",
    requireToken(token),
    {
      method: "POST",
      headers: { "Idempotency-Key": idempotencyKey },
      body: JSON.stringify({ amount_toman: amount }),
    },
  );

  if (!Number.isSafeInteger(result?.balance_after_toman) || result.balance_after_toman < 0) {
    throw new Error("پاسخ شارژ کیف پول معتبر نیست.");
  }
  return result.balance_after_toman;
}
