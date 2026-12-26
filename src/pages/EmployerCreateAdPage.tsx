import { makeDraft, offer, validation } from "@/components/features/Agreement/model";
import { saveDemoDraft, readDemoDraft, demoPath } from "@/components/features/Agreement/demoDraftStorage";
import { internshipEnd } from "@/features/internship/adPlan";

import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Dropdown } from "@/components/ui/Dropdown";

import { CreateAdStepper } from "@/components/features/EmployerCreateAd/CreateAdStepper";
import { AdKindStep } from "@/components/features/EmployerCreateAd/AdKindStep";
import { AdDetailsStep } from "@/components/features/EmployerCreateAd/AdDetailsStep";
import { AdDeliveryStep } from "@/components/features/EmployerCreateAd/AdDeliveryStep";
import { AdConditionsStep } from "@/components/features/EmployerCreateAd/AdConditionsStep";
import { AdReviewStep } from "@/components/features/EmployerCreateAd/AdReviewStep";
import { AdPublishStep } from "@/components/features/EmployerCreateAd/AdPublishStep";

import { WalletTopUpDialog } from "@/components/features/EmployerWallet/WalletTopUpDialog";

import { useCreateEmployerAd } from "@/hooks/useCreateEmployerAd";
import { useEmployerStore } from "@/store/employer/useEmployerStore";

import { adToForm, } from "@/utils/employerAdEdit";
import { canRepublishAd } from "@/utils/employerAdStatus";
import { mapAdServerErrors } from "@/utils/validateEmployerAd";

import {
  INITIAL_CREATE_AD_FORM,
  type CreateAdForm,
} from "@/types/Employer/createAd";

import type {
  EmployerAd,
  EmployerAdStatus,
} from "@/types/Employer/employer";

import {
  draftInput,
  loginEmployer,
  readEmployerSession,
  type EmployerType,
} from "@/services/Employer/workDraftApi";

import {
  downloadPostingAttachments,
  getEmployerAccessToken,
  getPostingById,
  getPublicationQuote,
  postingApiErrorMessage,
  PostingApiError,
  publishPosting,
  saveWorkPostingDraft,
  publishWorkDraft,
  type PublicationQuote,
  type PostingInput,
  type PostingKind,
} from "@/services/Employer/postingApi";

import { postingToForm } from "@/services/Employer/postingForm";


/* -------------------------------------------------------------------------- */
/*                            STATUS NORMALIZATION                            */
/* -------------------------------------------------------------------------- */

function normalizeEmployerStatus(status: string): EmployerAdStatus {
  const validStatuses: EmployerAdStatus[] = [
    "published",
    "collaboration",
    "expired",
    "closed",
  ];

  if (!validStatuses.includes(status as EmployerAdStatus)) {
    throw new Error(`وضعیت آگهی از طرف سرور شناخته نشد: ${status}`);
  }

  return status as EmployerAdStatus;
}


/* -------------------------------------------------------------------------- */
/*                              MAIN PAGE                                     */
/* -------------------------------------------------------------------------- */

export default function EmployerCreateAdPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const sourceId = params.get("republish");

  const backendRepublish = params.get("source") === "backend";

  const rawKind = params.get("kind");

  const kindHint: PostingKind | undefined =
    rawKind === "work" || rawKind === "internship"
      ? rawKind
      : undefined;

  const source = useEmployerStore(
    state => state.ads.find(ad => ad.id === sourceId),
  );

  // Backend republish flow
  if (backendRepublish && sourceId) {
    return (
      <BackendRepublishLoader
        sourceId={sourceId}
        kindHint={kindHint}
      />
    );
  }

  // Invalid backend republish URL
  if (backendRepublish && !sourceId) {
    return (
      <div
        dir="rtl"
        className="flex flex-col items-center gap-4 rounded-2xl border border-border-soft bg-white p-8 text-center"
      >
        <h1 className="text-card-title font-bold">
          آگهی موردنظر مشخص نشده است
        </h1>

        <p className="text-label text-text-secondary">
          شناسه آگهی برای انتشار مجدد ارسال نشده است.
        </p>

        <Button onClick={() => navigate("/employer/ads")}>
          بازگشت به آگهی‌ها
        </Button>
      </div>
    );
  }

  // Legacy local-store republish validation
  if (
    sourceId !== null &&
    (!source || !canRepublishAd(source))
  ) {
    return (
      <div
        dir="rtl"
        className="flex flex-col items-center gap-4 rounded-2xl border border-border-soft bg-white p-8 text-center"
      >
        <h1 className="text-card-title font-bold">
          انتشار دوباره امکان‌پذیر نیست
        </h1>

        <p className="text-label text-text-secondary">
          فقط آگهی‌های بسته‌شده یا منقضی‌شده قابل انتشار دوباره هستند.
        </p>

        <Button onClick={() => navigate("/employer/ads")}>
          بازگشت به آگهی‌ها
        </Button>
      </div>
    );
  }

  return (
    <CreateForm
      key={sourceId ?? "new"}
      source={source}
      backendInitialForm={!source&&kindHint ? {...INITIAL_CREATE_AD_FORM,kind:kindHint} : undefined}
    />
  );
}


/* -------------------------------------------------------------------------- */
/*                       BACKEND REPUBLISH DATA LOADER                        */
/* -------------------------------------------------------------------------- */

interface BackendRepublishData {
  id: number;
  title: string;
  kind: PostingKind;
  initialForm: CreateAdForm;
}

function BackendRepublishLoader({
  sourceId,
  kindHint,
}: {
  sourceId: string;
  kindHint?: PostingKind;
}) {
  const navigate = useNavigate();

  const [data, setData] = useState<BackendRepublishData | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadSource() {
      try {
        const id = Number(sourceId);

        if (!Number.isSafeInteger(id) || id < 1) {
          throw new Error("شناسه آگهی معتبر نیست.");
        }

        const token = getEmployerAccessToken();

        if (!token) {
          throw new Error(
            "برای دریافت آگهی قبلی، ابتدا وارد حساب کارفرما شوید.",
          );
        }

        // Fetch the original posting from backend
        const posting = await getPostingById(
          id,
          token,
          kindHint,
        );

        const kind = posting.details.opportunity_type;

        const currentForm = postingToForm(posting);

        // Validate the backend status
        const status = normalizeEmployerStatus(posting.status);

        // Build a temporary EmployerAd object for eligibility checking
        const sourceAd: EmployerAd = {
          id: String(posting.id),
          title: posting.title,
          kind,
          status,
          createdAt: posting.created_at,
          deadline: currentForm.deadline,
          applicants: [],
          applicantsCount: 0,
          newApplicantsCount: 0,
          source: "backend",
        };

        // Only expired or closed postings can be republished
        if (!canRepublishAd(sourceAd)) {
          throw new Error(
            "فقط آگهی‌های بسته‌شده یا منقضی‌شده قابل انتشار دوباره هستند.",
          );
        }

        // Download existing attachments for work postings
        let attachments: File[] = [];

        if (
          kind === "work" &&
          posting.attachments.length > 0
        ) {
          attachments = await downloadPostingAttachments(
            posting.attachments,
          );
        }

        // Prepare a new form based on the original posting
        const initialForm: CreateAdForm = {
          ...postingToForm(posting, attachments),

          // New publication requires new dates
          deadline: "",
          startDate: "",
          deliveryDate: "",

          // Terms must be accepted again
          acceptedTerms: false,
        };

        if (!active) return;

        setData({
          id: posting.id,
          title: posting.title,
          kind,
          initialForm,
        });

      } catch (reason) {
        if (active) {
          setError(postingApiErrorMessage(reason));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadSource();

    return () => {
      active = false;
    };
  }, [sourceId, kindHint]);

  if (loading) {
    return (
      <div
        role="status"
        className="rounded-2xl border border-border-soft bg-white p-8 text-center text-label text-text-secondary"
      >
        در حال بارگذاری اطلاعات آگهی...
      </div>
    );
  }

  if (!data) {
    return (
      <div
        dir="rtl"
        className="flex flex-col items-center gap-4 rounded-2xl border border-border-soft bg-white p-8 text-center"
      >
        <h1 className="text-card-title font-bold">
          دریافت آگهی برای انتشار مجدد ناموفق بود
        </h1>

        <p
          role="alert"
          className="text-label text-error"
        >
          {error || "اطلاعات آگهی دریافت نشد."}
        </p>

        <Button
          variant="secondary"
          onClick={() => navigate("/employer/ads")}
        >
          بازگشت به آگهی‌ها
        </Button>
      </div>
    );
  }

  return (
    <CreateForm
      key={`backend-republish-${data.id}`}
      backendSource={{
        id: data.id,
        title: data.title,
        kind: data.kind,
      }}
      backendInitialForm={data.initialForm}
    />
  );
}


/* -------------------------------------------------------------------------- */
/*                             CREATE FORM                                    */
/* -------------------------------------------------------------------------- */

function CreateForm({
  source,
  backendSource,
  backendInitialForm,
}: {
  source?: EmployerAd;

  backendSource?: {
    id: number;
    title: string;
    kind: PostingKind;
  };

  backendInitialForm?: CreateAdForm;
}) {
  const navigate = useNavigate();

  const isRepublish = Boolean(
    source || backendSource,
  );

  const sourceTitle =
    source?.title ?? backendSource?.title;

  const title = isRepublish
    ? "انتشار دوباره آگهی"
    : "آگهی جدید";

  const returnTo = backendSource
    ? `/employer/ads/${backendSource.id}/published?source=backend&kind=${backendSource.kind}&view=detail`
    : source
      ? `/employer/ads/${source.id}`
      : "/employer/ads";

  // Initial form for new, local-republished and backend-republished postings
  const initialForm: CreateAdForm =
    backendInitialForm ??
    (
      source
        ? {
            ...adToForm(source),

            deadline: "",
            startDate: "",
            deliveryDate: "",

            acceptedTerms: false,

            collaborationMode: "دورکاری",
          }
        : INITIAL_CREATE_AD_FORM
    );

  const {
    step,
    form,
    errors,
    updateField,
    validateAllSteps,
    applyServerErrors,
    nextStep,
    previousStep,
    goToStep,
  } = useCreateEmployerAd(initialForm);


  /* ------------------------------------------------------------------------ */
  /*                                STATES                                    */
  /* ------------------------------------------------------------------------ */

  const [loading, setLoading] = useState(false);

  const [publishError, setPublishError] = useState("");

  const [flowError, setFlowError] = useState("");

  const [cancelOpen, setCancelOpen] = useState(false);

  const [topUpOpen, setTopUpOpen] = useState(false);

  const [authReady, setAuthReady] = useState(
    () => Boolean(getEmployerAccessToken()),
  );

  const [employerType, setEmployerType] = useState<EmployerType>(
    readEmployerSession()?.type ?? "individual",
  );

  const [phone, setPhone] = useState("");

  const [password, setPassword] = useState("");

  const [quote, setQuote] = useState<PublicationQuote | null>(null);

  const [quoteLoading, setQuoteLoading] = useState(false);

  const [quoteError, setQuoteError] = useState("");

  const [quoteReload, setQuoteReload] = useState(0);


  /* ------------------------------------------------------------------------ */
  /*                              REQUEST LOCKS                               */
  /* ------------------------------------------------------------------------ */

  const publishing = useRef(false);
  const savedWorkDraft=useRef<{id:number;token:string;signature:string}|null>(null);

  const authenticating = useRef(false);

  const idempotency = useRef<{
    signature: string;
    key: string;
  } | null>(null);


  /* ------------------------------------------------------------------------ */
  /*                         PUBLICATION QUOTE                                 */
  /* ------------------------------------------------------------------------ */

  useEffect(() => {
    if (step !== 6) return;

    let active = true;

    const token = getEmployerAccessToken();

    if (!token) {
      setQuote(null);
      setQuoteLoading(false);

      setQuoteError(
        "برای مشاهده هزینه و موجودی کیف پول، ابتدا وارد حساب کارفرما شوید.",
      );

      return;
    }

    setQuoteLoading(true);
    setQuoteError("");

    getPublicationQuote(token)
      .then(result => {
        if (active) {
          setQuote(result);
        }
      })
      .catch(error => {
        if (active) {
          setQuote(null);

          setQuoteError(
            postingApiErrorMessage(error),
          );

          if (
            error instanceof PostingApiError &&
            error.status === 401
          ) {
            setAuthReady(false);
          }
        }
      })
      .finally(() => {
        if (active) {
          setQuoteLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [step, authReady, quoteReload]);


  /* ------------------------------------------------------------------------ */
  /*                         WALLET INFORMATION                               */
  /* ------------------------------------------------------------------------ */

  const balance = quote?.wallet_balance_toman ?? 0;

  const fee = quote?.fee_toman ?? 0;


  /* ------------------------------------------------------------------------ */
  /*                             EMPLOYER LOGIN                               */
  /* ------------------------------------------------------------------------ */

  async function handleLogin() {
    if (
      authenticating.current ||
      loading
    ) {
      return;
    }

    authenticating.current = true;

    setLoading(true);

    setFlowError("");

    try {
      await loginEmployer(
        employerType,
        phone,
        password,
      );

      setAuthReady(true);

    } catch (error) {
      setFlowError(
        postingApiErrorMessage(error),
      );

    } finally {
      setPassword("");

      authenticating.current = false;

      setLoading(false);
    }
  }


  /* ------------------------------------------------------------------------ */
  /*                         CONTINUE TO PAYMENT                              */
  /* ------------------------------------------------------------------------ */

  function previewAgreement(){
    if(!validateAllSteps())return;
    const internship=form.kind==="internship";
    const draft=makeDraft({title:form.title,amount:internship&&!form.hasAllowance?0:Number(form.budget),start:internship?form.deliveryDate:form.startDate,end:internship?internshipEnd(form):form.deliveryDate,deliverables:form.deliverables,parentRequired:form.ageRange!=="۱۸ سال به بالا",payment:internship?(form.internshipReleaseMode==="stages"?"milestones":"end"):(form.releaseMode??"milestones")});
    if(internship){draft.internship={unpaid:!form.hasAllowance,mode:form.collaborationMode,onsite:["حضوری","ترکیبی"].includes(form.collaborationMode)?{"نشانی محل":form.onsiteAddress??"","سرپرست":form.supervisorName??"","تماس":form.supervisorPhone??"","روزها":form.attendanceDays??"","ساعات":form.attendanceHours??"","برنامه آموزشی":form.learningProgram??""}:undefined};draft.terms.hours=Number(form.weeklyHours);}
    const issue=validation(draft);if(issue){setFlowError(issue);return;}
    const id="ad-preview-"+crypto.randomUUID();
    try{saveDemoDraft("employer",offer(draft,"employer"),id);if(!readDemoDraft("employer",id))throw new Error("ذخیره پیش‌نمایش ناموفق بود.");navigate(demoPath("employer",false,id));}catch(err){setFlowError(err instanceof Error?err.message:"پیش‌نمایش آماده نشد.");}
  }

  async function continueToPayment() {
    if (
      loading ||
      step !== 5 ||
      !validateAllSteps()
    ) {
      return;
    }

    setFlowError("");

    const token = getEmployerAccessToken();

    if (!token) {
      setAuthReady(false);

      setFlowError(
        "برای ادامه و انتشار آگهی، ابتدا با حساب کارفرما وارد شوید.",
      );

      return;
    }

    if(form.kind==="work"){
      if(publishing.current)return;
      publishing.current=true;setLoading(true);
      try {
        const input=draftInput(form);
        const signature=JSON.stringify({input,attachments:form.attachments.map(f=>[f.name,f.size,f.lastModified])});
        const previous=savedWorkDraft.current;
        if(!previous||previous.token!==token||previous.signature!==signature){
          const id=await saveWorkPostingDraft(input,form.attachments,token,previous?.token===token?previous.id:undefined);
          savedWorkDraft.current={id,token,signature};
        }
        nextStep();
      }catch(error){
        if(error instanceof PostingApiError&&applyServerErrors(mapAdServerErrors(error.fieldMessages,"work")))return;
        setFlowError(postingApiErrorMessage(error));
      }finally{publishing.current=false;setLoading(false);}
      return;
    }
    nextStep();
  }


  /* ------------------------------------------------------------------------ */
  /*                            PUBLISH POSTING                               */
  /* ------------------------------------------------------------------------ */

  async function publishAd() {
    if (
      publishing.current ||
      loading ||
      step !== 6 ||
      !form.kind ||
      !form.acceptedTerms
    ) {
      return;
    }

    const token = getEmployerAccessToken();

    if (!token) {
      setPublishError(
        "نشست ورود معتبر نیست؛ دوباره وارد حساب کارفرما شوید.",
      );

      setAuthReady(false);

      return;
    }

    if (!quote) {
      setPublishError(
        quoteError ||
        "امکان بررسی موجودی کیف پول وجود ندارد.",
      );

      return;
    }

    if (!quote.can_pay) {
      setPublishError(
        "موجودی کیف پول برای انتشار این آگهی کافی نیست.",
      );

      return;
    }

    const kind = form.kind;

    if (!validateAllSteps()) return;

    let input: PostingInput;

    try {
      input = draftInput(form);

    } catch (error) {
      setPublishError(
        postingApiErrorMessage(error),
      );

      return;
    }

    // Build a stable signature for idempotency
    const signature = JSON.stringify({
      input,

      attachments: form.attachments.map(file => ({
        name: file.name,
        size: file.size,
        type: file.type,
        lastModified: file.lastModified,
      })),
    });

    if (
      !idempotency.current ||
      idempotency.current.signature !== signature
    ) {
      idempotency.current = {
        signature,
        key: crypto.randomUUID(),
      };
    }

    publishing.current = true;

    setLoading(true);

    setPublishError("");

    try {
      // Publication and wallet debit happen in one backend transaction
      const draft=savedWorkDraft.current;
      if(kind==="work"&&(!draft||draft.token!==token))throw new Error("ابتدا پیش‌نویس آگهی را ذخیره کنید و دوباره به مرحله پرداخت برگردید.");
      const publication = kind==="work"?await publishWorkDraft(draft!.id,token):await publishPosting(input,idempotency.current.key,token);
      const attachmentWarning = "";
      navigate(
        `/employer/ads/${publication.id}/published?source=backend&kind=${kind}`,
        {
          replace: true,

          state: {
            backendPublication: true,
            attachmentWarning,
          },
        },
      );

    } catch (error) {
      if (
        error instanceof PostingApiError &&
        (error.status === 400 || error.status === 422) &&
        applyServerErrors(mapAdServerErrors(error.fieldMessages, kind))
      ) return;

      setPublishError(
        postingApiErrorMessage(error),
      );

      if (
        error instanceof PostingApiError &&
        error.status === 402
      ) {
        idempotency.current = null;

        setQuoteReload(value => value + 1);
      }

    } finally {
      publishing.current = false;

      setLoading(false);
    }
  }


  /* ------------------------------------------------------------------------ */
  /*                                RENDER                                    */
  /* ------------------------------------------------------------------------ */

  return (
    <div className="flex min-w-0 flex-col gap-4 lg:gap-5">

      {/* Page Header */}
      <PageHeader
        breadcrumb={[
          {
            label: "آگهی‌ها",
            to: "/employer/ads",
          },

          ...(sourceTitle
            ? [
                {
                  label: sourceTitle,
                  to: returnTo,
                },
              ]
            : []),

          {
            label: title,
          },
        ]}
        title={title}
        subtitle={`مرحله ${step.toLocaleString("fa-IR")} از ${(6).toLocaleString("fa-IR")}`}
      />


      {/* Republish Information */}
      {isRepublish && (
        <div className="rounded-xl border border-border-soft bg-green-7 p-4 text-label leading-7">
          اطلاعات آگهی قبلی در فرم قرار گرفته است.

          مهلت درخواست و تحویل جدید را تعیین کنید.

          پس از پرداخت، آگهی جدید بدون متقاضی منتشر می‌شود
          و آگهی قبلی محفوظ می‌ماند.
        </div>
      )}


      {/* Stepper */}
      <CreateAdStepper isInternship={form.kind === "internship"}
        step={step}
        onSelect={target => {
          if (!loading) {
            goToStep(target);
          }
        }}
      />


      {/* Main Form */}
      <section className="rounded-2xl border border-border-soft bg-white p-4 lg:p-6">

        {/* Step 1: Ad Kind */}
        {step === 1 && (
          <AdKindStep
            value={form.kind}
            onChange={value => {
              updateField("kind", value);
            }}
            disabled={loading}
            error={errors.kind}
          />
        )}


        {/* Step 2: Ad Details */}
        {step === 2 && (
          <AdDetailsStep
            form={form}
            errors={errors}
            updateField={updateField}
          />
        )}


        {/* Step 3: Conditions */}
        {step === 3 && (
          <AdConditionsStep
            form={form}
            errors={errors}
            updateField={updateField}
          />
        )}


        {/* Step 4: Review and Authentication */}
        {step === 4 && <AdDeliveryStep form={form} errors={errors} updateField={updateField} />}
        {step === 5 && (
          <>
            <AdReviewStep
              form={form}
              error={errors.acceptedTerms}
              onAccept={value => {
                if (!loading) {
                  updateField("acceptedTerms", value);
                }
              }}
              onEdit={target => {
                if (!loading) {
                  goToStep(target);
                }
              }}
            />

            <div className="rounded-xl border border-border-soft bg-background-page p-4 flex flex-wrap items-center justify-between gap-3"><div><strong>پیش‌نمایش مسیر قرارداد</strong><p className="text-caption">بررسی تنظیم قرارداد و همکاری با اطلاعات همین آگهی؛ بدون انتشار و پرداخت واقعی.</p></div><Button variant="secondary" disabled={loading||!authReady||!form.acceptedTerms} onClick={previewAgreement}>مشاهده پیش‌نمایش</Button></div>
            {!authReady && (
              <div className="mt-4 flex flex-col gap-3 rounded-xl border border-border-soft bg-background-page p-4">

                <h3 className="text-label font-bold">
                  ورود به حساب کارفرما
                </h3>

                <div className="grid gap-3 md:grid-cols-2">

                  <Dropdown
                    value={
                      employerType === "individual"
                        ? "حقیقی"
                        : "حقوقی"
                    }
                    options={[
                      "حقیقی",
                      "حقوقی",
                    ]}
                    onChange={value => {
                      setEmployerType(
                        value === "حقیقی"
                          ? "individual"
                          : "legal",
                      );
                    }}
                    disabled={loading}
                  />

                  <input
                    aria-label="شماره موبایل"
                    type="tel"
                    autoComplete="username"
                    placeholder="شماره موبایل"
                    value={phone}
                    onChange={event => {
                      setPhone(event.target.value);
                    }}
                    disabled={loading}
                    className="rounded-lg border border-border-soft bg-white px-3 py-2 text-label"
                  />

                  <input
                    aria-label="رمز عبور"
                    type="password"
                    autoComplete="current-password"
                    placeholder="رمز عبور"
                    value={password}
                    onChange={event => {
                      setPassword(event.target.value);
                    }}
                    disabled={loading}
                    className="rounded-lg border border-border-soft bg-white px-3 py-2 text-label"
                  />

                  <Button
                    variant="secondary"
                    disabled={
                      loading ||
                      !phone ||
                      !password
                    }
                    onClick={handleLogin}
                  >
                    ورود
                  </Button>

                </div>
              </div>
            )}

            {flowError && (
              <p
                role="alert"
                className="mt-3 text-label text-error"
              >
                {flowError}
              </p>
            )}
          </>
        )}


        {/* Step 5: Publication and Payment */}
        {step === 6 && (
          <>
            <AdPublishStep
              fee={fee}
              balance={balance}
              error={publishError || quoteError}
            />

            {quoteLoading && (
              <p
                role="status"
                className="mt-3 text-caption text-text-secondary"
              >
                در حال بررسی هزینه انتشار و موجودی کیف پول...
              </p>
            )}

            {!quoteLoading && quote && (
              <div className="mt-4 flex flex-col gap-3 rounded-xl border border-border-soft bg-background-page p-4 sm:flex-row sm:items-center sm:justify-between">

                <p className="text-caption leading-6 text-text-secondary">
                  {quote.can_pay
                    ? "با تأیید نهایی، هزینه انتشار از کیف پول شما کسر می‌شود."
                    : `برای انتشار این آگهی به ${(quote.fee_toman - quote.wallet_balance_toman).toLocaleString("fa-IR")} تومان موجودی بیشتر نیاز دارید.`
                  }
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


        {/* Navigation Buttons */}
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row">

          {step > 1 ? (
            <Button
              variant="secondary"
              onClick={previousStep}
              disabled={loading}
              className="sm:min-w-24"
            >
              قبل
            </Button>
          ) : (
            <Button
              variant="secondary"
              onClick={() => setCancelOpen(true)}
            >
              انصراف
            </Button>
          )}

          <Button
            className="flex-1"
            fullWidth
            loading={loading}
            disabled={
              loading ||
              (step === 5 && !authReady) ||
              (
                step === 6 &&
                (
                  quoteLoading ||
                  !quote ||
                  !quote.can_pay
                )
              )
            }
            onClick={
              step === 6
                ? publishAd
                : step === 5
                  ? continueToPayment
                  : nextStep
            }
          >
            {step === 6
              ? (
                  isRepublish
                    ? "پرداخت و انتشار دوباره"
                    : "پرداخت و انتشار آگهی"
                )
              : step === 5
                ? "ادامه به پرداخت"
                : "ادامه"
            }
          </Button>

        </div>

      </section>


      {/* Wallet Top-Up Dialog */}
      <WalletTopUpDialog
        isOpen={topUpOpen}
        onClose={() => setTopUpOpen(false)}
        onSuccess={() => {
          setQuoteReload(value => value + 1);
        }}
        minimumNeeded={Math.max(0, fee - balance)}
      />


      {/* Cancel Dialog */}
      <Dialog
        showCloseButton={false}
        isOpen={cancelOpen}
        title="انصراف از انتشار آگهی"
        onClose={() => setCancelOpen(false)}
      >
        <p className="text-label text-text-secondary">
          اطلاعات واردشده هنوز منتشر نشده است.
          با خروج از این صفحه، تغییرات ذخیره‌نشده از بین می‌روند.
          آیا مطمئن هستید؟
        </p>

        <div className="mt-5 flex flex-col gap-3">

          <Button
            variant="secondary"
            fullWidth
            onClick={() => setCancelOpen(false)}
          >
            ادامه
          </Button>

          <Button
            color="error"
            fullWidth
            onClick={() => navigate(returnTo)}
          >
            انصراف
          </Button>

        </div>
      </Dialog>

    </div>
  );
}
