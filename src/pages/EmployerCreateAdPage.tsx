import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { CreateAdStepper } from "@/components/features/EmployerCreateAd/CreateAdStepper";
import { AdKindStep } from "@/components/features/EmployerCreateAd/AdKindStep";
import { AdDetailsStep } from "@/components/features/EmployerCreateAd/AdDetailsStep";
import { AdConditionsStep } from "@/components/features/EmployerCreateAd/AdConditionsStep";
import { AdReviewStep } from "@/components/features/EmployerCreateAd/AdReviewStep";
import { WalletTopUpDialog } from "@/components/features/EmployerWallet/WalletTopUpDialog";
import { AdPublishStep } from "@/components/features/EmployerCreateAd/AdPublishStep";
import { useCreateEmployerAd } from "@/hooks/useCreateEmployerAd";
import { useEmployerStore } from "@/store/employer/useEmployerStore";
import { useToastStore } from "@/store/ui/useToastStore";
import { adToForm } from "@/utils/employerAdEdit";
import { canRepublishAd } from "@/utils/employerAdStatus";
import { validateAdDates } from "@/utils/dateValidation";
import { INITIAL_CREATE_AD_FORM } from "@/types/Employer/createAd";
import type { EmployerAd } from "@/types/Employer/employer";
import { Dropdown } from "@/components/ui/Dropdown";
import {
  draftInput,
  loginEmployer,
  readEmployerSession,
  type EmployerType,
} from "@/services/Employer/workDraftApi";
import {
  getEmployerAccessToken,
  getPublicationQuote,
  postingApiErrorMessage,
  PostingApiError,
  publishPosting,
  replacePostingAttachments,
  type PublicationQuote,
} from "@/services/Employer/postingApi";

export default function EmployerCreateAdPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const sourceId = params.get("republish");
  const source = useEmployerStore(state => state.ads.find(ad => ad.id === sourceId));

  if (sourceId !== null && (!source || !canRepublishAd(source))) return (
    <div dir="rtl" className="flex flex-col items-center gap-4 rounded-2xl border border-border-soft bg-white p-8 text-center">
      <h1 className="text-card-title font-bold">انتشار دوباره امکان‌پذیر نیست</h1>
      <p className="text-label text-text-secondary">فقط آگهی‌های بسته‌شده یا منقضی‌شده قابل انتشار دوباره هستند.</p>
      <Button onClick={() => navigate("/employer/ads")}>بازگشت به آگهی‌ها</Button>
    </div>
  );

  return <CreateForm key={sourceId ?? "new"} source={source} />;
}

function CreateForm({ source }: { source?: EmployerAd }) {
  const navigate = useNavigate();
  const showToast = useToastStore(state => state.showToast);
  const isRepublish = Boolean(source);
  const title = isRepublish ? "انتشار دوباره آگهی" : "آگهی جدید";
  const returnTo = source ? `/employer/ads/${source.id}` : "/employer/ads";
  const { step, form, errors, updateField, validateStep, nextStep, previousStep, goToStep } = useCreateEmployerAd(
    source
      ? {
          ...adToForm(source),
          deadline: "",
          deliveryDate: "",
          acceptedTerms: false,
          collaborationMode: source.collaborationMode === "دورکاری"
            ? "آنلاین"
            : (source.collaborationMode ?? ""),
        }
      : INITIAL_CREATE_AD_FORM,
  );

  const [loading, setLoading] = useState(false);
  const [publishError, setPublishError] = useState("");
  const [flowError, setFlowError] = useState("");
  const [cancelOpen, setCancelOpen] = useState(false);
  const [topUpOpen, setTopUpOpen] = useState(false);
  const [authReady, setAuthReady] = useState(() => Boolean(getEmployerAccessToken()));
  const [employerType, setEmployerType] = useState<EmployerType>(readEmployerSession()?.type ?? "individual");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [quote, setQuote] = useState<PublicationQuote | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState("");
  const [quoteReload, setQuoteReload] = useState(0);

  const publishing = useRef(false);
  const authenticating = useRef(false);
  const idempotency = useRef<{ signature: string; key: string } | null>(null);

  useEffect(() => {
    if (step !== 5) return;
    let active = true;
    const token = getEmployerAccessToken();
    if (!token) {
      setQuote(null);
      setQuoteLoading(false);
      setQuoteError("برای مشاهده هزینه و موجودی کیف پول، ابتدا وارد حساب کارفرما شوید.");
      return;
    }

    setQuoteLoading(true);
    setQuoteError("");
    getPublicationQuote(token)
      .then(result => {
        if (active) setQuote(result);
      })
      .catch(error => {
        if (active) {
          setQuote(null);
          setQuoteError(postingApiErrorMessage(error));
          if (error instanceof PostingApiError && error.status === 401) setAuthReady(false);
        }
      })
      .finally(() => {
        if (active) setQuoteLoading(false);
      });

    return () => {
      active = false;
    };
  }, [step, authReady, quoteReload]);

  const balance = quote?.wallet_balance_toman ?? 0;
  const fee = quote?.fee_toman ?? 0;
  const insufficient = !quote || !quote.can_pay || balance < fee;

  async function handleLogin() {
    if (authenticating.current || loading) return;
    authenticating.current = true;
    setLoading(true);
    setFlowError("");
    try {
      await loginEmployer(employerType, phone, password);
      setAuthReady(true);
    } catch (error) {
      setFlowError(postingApiErrorMessage(error));
    } finally {
      setPassword("");
      authenticating.current = false;
      setLoading(false);
    }
  }

  function continueToPayment() {
    if (loading || step !== 4 || !validateStep()) return;
    setFlowError("");
    if (!getEmployerAccessToken()) {
      setAuthReady(false);
      setFlowError("برای ادامه و انتشار آگهی، ابتدا با حساب کارفرما وارد شوید.");
      return;
    }
    try {
      // Build once here to validate the complete API payload before showing payment.
      draftInput(form);
      nextStep();
    } catch (error) {
      setFlowError(postingApiErrorMessage(error));
    }
  }

  async function publishAd() {
    if (publishing.current || loading || step !== 5 || !form.kind || !form.acceptedTerms) return;
    const token = getEmployerAccessToken();
    if (!token) {
      setPublishError("نشست ورود معتبر نیست؛ دوباره وارد حساب کارفرما شوید.");
      setAuthReady(false);
      return;
    }
    if (!quote) {
      setPublishError(quoteError || "هزینه و موجودی کیف پول از سرور دریافت نشده است.");
      return;
    }
    if (!quote.can_pay) {
      setPublishError("موجودی کیف پول برای انتشار این آگهی کافی نیست.");
      return;
    }

    const kind = form.kind;
    const dateErrors = validateAdDates(form.deadline, form.deliveryDate, kind === "internship");
    if (dateErrors.deadline || dateErrors.deliveryDate) {
      goToStep(3);
      showToast({
        tone: "error",
        title: "تاریخ‌ها را بررسی کنید",
        description: dateErrors.deadline ?? dateErrors.deliveryDate ?? "",
      });
      return;
    }

    let input;
    try {
      input = draftInput(form);
    } catch (error) {
      setPublishError(postingApiErrorMessage(error));
      return;
    }

    const signature = JSON.stringify({
      input,
      attachments: form.attachments.map(file => ({ name: file.name, size: file.size, type: file.type, lastModified: file.lastModified })),
    });
    if (!idempotency.current || idempotency.current.signature !== signature) {
      idempotency.current = { signature, key: crypto.randomUUID() };
    }

    publishing.current = true;
    setLoading(true);
    setPublishError("");
    try {
      // The API debits the real publication fee and publishes in one transaction.
      const publication = await publishPosting(input, idempotency.current.key, token);

      let attachmentWarning = "";
      if (kind === "work" && form.attachments.length > 0) {
        try {
          await replacePostingAttachments(publication.id, form.attachments, token);
        } catch (error) {
          // Publication has already succeeded. Never retry the paid POST because an upload failed.
          attachmentWarning = `آگهی منتشر شد، اما بارگذاری پیوست‌ها کامل نشد: ${postingApiErrorMessage(error)}`;
        }
      }

      navigate(`/employer/ads/${publication.id}/published?source=backend&kind=${kind}`, {
        replace: true,
        state: { backendPublication: true, attachmentWarning },
      });
    } catch (error) {
      setPublishError(postingApiErrorMessage(error));
      if (error instanceof PostingApiError && error.status === 402) {
        idempotency.current = null;
        setQuoteReload(value => value + 1);
      }
    } finally {
      publishing.current = false;
      setLoading(false);
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
      <PageHeader
        breadcrumb={[
          { label: "آگهی‌ها", to: "/employer/ads" },
          ...(source ? [{ label: source.title, to: returnTo }] : []),
          { label: title },
        ]}
        title={title}
        subtitle={`مرحله ${step.toLocaleString("fa-IR")} از ۵`}
      />

      {source && (
        <div className="rounded-xl border border-border-soft bg-green-7 p-4 text-label leading-7">
          اطلاعات آگهی قبلی در فرم قرار گرفته است. مهلت درخواست و تحویل جدید را تعیین کنید. پس از پرداخت، آگهی جدید بدون متقاضی منتشر می‌شود و آگهی قبلی محفوظ می‌ماند.
        </div>
      )}

      <CreateAdStepper step={step} onSelect={target => { if (!loading) goToStep(target); }} />

      <section className="rounded-2xl border border-border-soft bg-white p-4 lg:p-6">
        {step === 1 && (
          <AdKindStep value={form.kind} onChange={value => updateField("kind", value)} disabled={loading} />
        )}
        {step === 2 && <AdDetailsStep form={form} errors={errors} updateField={updateField} />}
        {step === 3 && <AdConditionsStep form={form} errors={errors} updateField={updateField} />}
        {step === 4 && (
          <>
            <AdReviewStep
              form={form}
              error={errors.acceptedTerms}
              onAccept={value => { if (!loading) updateField("acceptedTerms", value); }}
              onEdit={target => { if (!loading) goToStep(target); }}
            />
            {!authReady && (
              <div className="mt-4 flex flex-col gap-3 rounded-xl border border-border-soft bg-background-page p-4">
                <h3 className="text-label font-bold">ورود به حساب کارفرما</h3>
                <div className="grid gap-3 md:grid-cols-2">
                  <Dropdown
                    value={employerType === "individual" ? "حقیقی" : "حقوقی"}
                    options={["حقیقی", "حقوقی"]}
                    onChange={value => setEmployerType(value === "حقیقی" ? "individual" : "legal")}
                    disabled={loading}
                  />
                  <input
                    aria-label="شماره موبایل"
                    type="tel"
                    autoComplete="username"
                    placeholder="شماره موبایل"
                    value={phone}
                    onChange={event => setPhone(event.target.value)}
                    disabled={loading}
                    className="rounded-lg border border-border-soft bg-white px-3 py-2 text-label"
                  />
                  <input
                    aria-label="رمز عبور"
                    type="password"
                    autoComplete="current-password"
                    placeholder="رمز عبور"
                    value={password}
                    onChange={event => setPassword(event.target.value)}
                    disabled={loading}
                    className="rounded-lg border border-border-soft bg-white px-3 py-2 text-label"
                  />
                  <Button variant="secondary" disabled={loading || !phone || !password} onClick={handleLogin}>
                    ورود
                  </Button>
                </div>
              </div>
            )}
            {flowError && <p role="alert" className="mt-3 text-label text-error">{flowError}</p>}
          </>
        )}

        {step === 5 && (
          <>
            <AdPublishStep
              fee={fee}
              balance={balance}
              error={publishError || quoteError}
            />
            {quoteLoading && <p role="status" className="mt-3 text-caption text-text-secondary">در حال دریافت هزینه انتشار و موجودی کیف پول از سرور…</p>}
            {!quoteLoading && quote && (
              <div className="mt-4 flex flex-col gap-3 rounded-xl border border-border-soft bg-background-page p-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-caption leading-6 text-text-secondary">
                  {quote.can_pay
                    ? "موجودی و هزینه انتشار از سرور دریافت شده است. با تأیید نهایی، هزینه در همان تراکنش انتشار کسر می‌شود."
                    : `برای انتشار این آگهی به ${(quote.fee_toman - quote.wallet_balance_toman).toLocaleString("fa-IR")} تومان موجودی بیشتر نیاز دارید.`}
                </p>
                <Button
                  variant="secondary"
                  disabled={loading}
                  className="shrink-0"
                  onClick={() => setTopUpOpen(true)}
                >
                  شارژ کیف پول
                </Button>
              </div>
            )}
          </>
        )}

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row">
          {step > 1
            ? <Button variant="secondary" onClick={previousStep} disabled={loading} className="sm:min-w-24">قبل</Button>
            : <Button variant="secondary" onClick={() => setCancelOpen(true)}>انصراف</Button>}
          <Button
            className="flex-1"
            fullWidth
            loading={loading}
            disabled={
              loading ||
              (step === 1 && !form.kind) ||
              (step === 4 && !authReady) ||
              (step === 5 && (quoteLoading || !quote || !quote.can_pay))
            }
            onClick={step === 5 ? publishAd : step === 4 ? continueToPayment : nextStep}
          >
            {step === 5
              ? (isRepublish ? "پرداخت و انتشار دوباره" : "پرداخت و انتشار آگهی")
              : step === 4 ? "ادامه به پرداخت" : "ادامه"}
          </Button>
        </div>
      </section>

      <WalletTopUpDialog
        isOpen={topUpOpen}
        onClose={() => setTopUpOpen(false)}
        onSuccess={() => setQuoteReload(value => value + 1)}
        minimumNeeded={Math.max(0, fee - balance)}
      />

      <Dialog isOpen={cancelOpen} title="انصراف از انتشار آگهی" onClose={() => setCancelOpen(false)}>
        <p className="text-label text-text-secondary">اطلاعات واردشده هنوز منتشر نشده است. با خروج از این صفحه، تغییرات ذخیره‌نشده از بین می‌روند. آیا مطمئن هستید؟</p>
        <div className="mt-5 flex flex-col gap-3">
          <Button variant="secondary" fullWidth onClick={() => setCancelOpen(false)}>ادامه</Button>
          <Button color="error" fullWidth onClick={() => navigate(returnTo)}>انصراف</Button>
        </div>
      </Dialog>
    </div>
  );
}
