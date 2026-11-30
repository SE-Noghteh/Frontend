from pathlib import Path

ROOT = Path.cwd()
FLOW_PATH = ROOT / "src/components/features/Auth/Parent/ParentSignupFlow.tsx"
ROUTES_PATH = ROOT / "src/routes/routes.tsx"
DRAFT_PATH = ROOT / "src/components/features/Auth/Parent/parentSignupDraft.ts"
TERMS_PATH = ROOT / "src/pages/ParentTermsPage.tsx"


def read_required(path: Path) -> str:
    if not path.exists():
        raise FileNotFoundError(f"File not found: {path.relative_to(ROOT)}")
    return path.read_text(encoding="utf-8")


def replace_once_or_already(content: str, old: str, new: str, label: str) -> str:
    if new in content:
        return content
    count = content.count(old)
    if count != 1:
        raise RuntimeError(
            f"Could not locate exactly one insertion point for {label} (found {count}). "
            "No project files have been changed. Confirm branch feat/parent-auth."
        )
    return content.replace(old, new, 1)


def main() -> None:
    flow = read_required(FLOW_PATH)
    routes = read_required(ROUTES_PATH)

    flow = replace_once_or_already(
        flow,
        'import { AuthField } from "@/components/features/Auth/Parent/AuthField";',
        'import { AuthField } from "@/components/features/Auth/Parent/AuthField";\n'
        'import {\n'
        '  clearParentSignupDraft,\n'
        '  getParentSignupDraft,\n'
        '  saveParentSignupDraft,\n'
        '} from "@/components/features/Auth/Parent/parentSignupDraft";',
        "draft helper import",
    )

    flow = replace_once_or_already(
        flow,
        'export function ParentSignupFlow() {\n'
        '  const [searchParams] = useSearchParams();',
        'export function ParentSignupFlow() {\n'
        '  const [searchParams] = useSearchParams();\n'
        '  const [restoredDraft] = useState(() =>\n'
        '    getParentSignupDraft(),\n'
        '  );',
        "draft restore hook",
    )

    old_states = """  const [step, setStep] =
    useState<1 | 2 | 3 | 4>(1);
  const [code, setCode] = useState(
    normalizeInvitationCode(initialCode),
  );
  const [invitation, setInvitation] =
    useState<ParentInvitationInfo | null>(
      null,
    );

  const [relationship, setRelationship] =
    useState<ParentRelationship | "">("");
  const [identityDocument, setIdentityDocument] =
    useState<File | null>(null);
  const [consentVideo, setConsentVideo] =
    useState<File | null>(null);

  const [password, setPassword] =
    useState("");
  const [confirmPassword, setConfirmPassword] =
    useState("");
  const [consentAccepted, setConsentAccepted] =
    useState(false);

  const [errors, setErrors] =
    useState<FormErrors>({});
  const [inviteError, setInviteError] =
    useState<string | null>(null);"""

    new_states = """  const [step, setStep] =
    useState<1 | 2 | 3 | 4>(
      restoredDraft?.step ?? 1,
    );
  const [code, setCode] = useState(
    restoredDraft?.code ??
      normalizeInvitationCode(initialCode),
  );
  const [invitation, setInvitation] =
    useState<ParentInvitationInfo | null>(
      restoredDraft?.invitation ?? null,
    );

  const [relationship, setRelationship] =
    useState<ParentRelationship | "">(
      restoredDraft?.relationship ?? "",
    );
  const [identityDocument, setIdentityDocument] =
    useState<File | null>(
      restoredDraft?.identityDocument ?? null,
    );
  const [consentVideo, setConsentVideo] =
    useState<File | null>(
      restoredDraft?.consentVideo ?? null,
    );

  const [password, setPassword] =
    useState(restoredDraft?.password ?? "");
  const [confirmPassword, setConfirmPassword] =
    useState(restoredDraft?.confirmPassword ?? "");
  const [consentAccepted, setConsentAccepted] =
    useState(restoredDraft?.consentAccepted ?? false);

  const [errors, setErrors] =
    useState<FormErrors>(restoredDraft?.errors ?? {});
  const [inviteError, setInviteError] =
    useState<string | null>(
      restoredDraft?.inviteError ?? null,
    );"""

    flow = replace_once_or_already(
        flow, old_states, new_states, "signup field state restoration"
    )

    flow = replace_once_or_already(
        flow,
        "      setResult(response);\n      setOtpOpen(false);",
        "      clearParentSignupDraft();\n"
        "      setResult(response);\n"
        "      setOtpOpen(false);",
        "clear draft after successful OTP verification",
    )

    old_click = """                  onClick={(event) =>
                    event.stopPropagation()
                  }"""
    new_click = """                  onClick={(event) => {
                    saveParentSignupDraft({
                      step,
                      code,
                      invitation,
                      relationship,
                      identityDocument,
                      consentVideo,
                      password,
                      confirmPassword,
                      consentAccepted,
                      errors,
                      inviteError,
                    });
                    event.stopPropagation();
                  }}"""

    flow = replace_once_or_already(
        flow, old_click, new_click, "save draft before opening terms"
    )

    routes = replace_once_or_already(
        routes,
        'import ParentSignupPage from "@/pages/ParentSignupPage";',
        'import ParentSignupPage from "@/pages/ParentSignupPage";\n'
        'import ParentTermsPage from "@/pages/ParentTermsPage";',
        "terms page import",
    )

    routes = replace_once_or_already(
        routes,
        """  {
    path: "/parent/signup",
    element: <ParentSignupPage />,
  },""",
        """  {
    path: "/parent/signup",
    element: <ParentSignupPage />,
  },
  {
    path: "/parent/terms",
    element: <ParentTermsPage />,
  },""",
        "terms route registration",
    )

    # Write only after every expected source location has been validated.
    FLOW_PATH.write_text(flow, encoding="utf-8")
    ROUTES_PATH.write_text(routes, encoding="utf-8")
    DRAFT_PATH.parent.mkdir(parents=True, exist_ok=True)
    DRAFT_PATH.write_text(DRAFT_SOURCE, encoding="utf-8")
    TERMS_PATH.parent.mkdir(parents=True, exist_ok=True)
    TERMS_PATH.write_text(TERMS_SOURCE, encoding="utf-8")

    print("Parent signup terms page and navigation were applied.")
    print("Updated: ParentSignupFlow.tsx, routes.tsx")
    print("Created: parentSignupDraft.ts, ParentTermsPage.tsx")


DRAFT_SOURCE = r"""import type {
  ParentInvitationInfo,
  ParentRelationship,
} from "@/types/Auth/parentAuth";

type ParentSignupErrors = {
  relationship?: string;
  password?: string;
  confirmPassword?: string;
  identity?: string;
  video?: string;
  consent?: string;
  global?: string;
};

export interface ParentSignupDraft {
  step: 1 | 2 | 3 | 4;
  code: string;
  invitation: ParentInvitationInfo | null;
  relationship: ParentRelationship | "";
  identityDocument: File | null;
  consentVideo: File | null;
  password: string;
  confirmPassword: string;
  consentAccepted: boolean;
  errors: ParentSignupErrors;
  inviteError: string | null;
}

let parentSignupDraft: ParentSignupDraft | null = null;

/**
 * Keeps the draft in memory while navigating to the terms page.
 * File objects stay available without serializing sensitive data to storage.
 */
export function saveParentSignupDraft(
  draft: ParentSignupDraft,
): void {
  parentSignupDraft = draft;
}

export function getParentSignupDraft():
  | ParentSignupDraft
  | null {
  return parentSignupDraft;
}

export function clearParentSignupDraft(): void {
  parentSignupDraft = null;
}
"""

TERMS_SOURCE = r"""import {
  ArrowRight,
  FileText,
  ShieldCheck,
} from "lucide-react";
import {
  Link,
  useNavigate,
} from "react-router-dom";

import { ParentAuthLayout } from "@/components/features/Auth/Parent/ParentAuthLayout";
import { Button } from "@/components/ui/Button";

const SAMPLE_SECTIONS = [
  {
    title: "۱. شرایط استفاده",
    body: "استفاده از خدمات زدلنسر به معنی مطالعه و پذیرش شرایط استفاده از سامانه است. کاربر متعهد می‌شود اطلاعات صحیح و به‌روز در سامانه ثبت کند.",
  },
  {
    title: "۲. مسئولیت والد یا سرپرست",
    body: "والد یا سرپرست مسئول بررسی اطلاعات ثبت‌شده و نظارت بر استفاده نوجوان از خدماتی است که در چارچوب سامانه ارائه می‌شوند.",
  },
  {
    title: "۳. مدارک و احراز هویت",
    body: "مدارک هویتی و اطلاعات ارائه‌شده برای بررسی و تأیید حساب استفاده می‌شوند. کاربر باید از ارسال مدارک مخدوش یا متعلق به اشخاص دیگر خودداری کند.",
  },
  {
    title: "۴. حریم خصوصی و حفاظت از اطلاعات",
    body: "اطلاعات حساب و مدارک بارگذاری‌شده در محدوده ارائه خدمات، پشتیبانی، امنیت و الزامات اجرایی سامانه مورد استفاده قرار می‌گیرند.",
  },
  {
    title: "۵. تغییرات قوانین",
    body: "این متن صرفاً نمونه نمایشی است و در نسخه نهایی محصول با متن تأییدشده جایگزین خواهد شد.",
  },
];

export default function ParentTermsPage() {
  const navigate = useNavigate();

  return (
    <ParentAuthLayout activeTab="signup" hideTabs>
      <article className="mx-auto w-full max-w-[680px]">
        <div className="flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-info-soft text-action-primary">
            <FileText size={20} aria-hidden="true" />
          </span>
          <div>
            <p className="text-caption font-bold text-action-primary">
              صفحه نمونه
            </p>
            <h1 className="mt-1 text-page-title font-black text-text-primary">
              قوانین زدلنسر و حریم خصوصی
            </h1>
            <p className="mt-2 text-label leading-7 text-text-secondary">
              این صفحه برای نمایش نمونه قوانین طراحی شده است. برای ادامه ثبت‌نام،
              پس از مطالعه می‌توانی به مرحله حساب کاربری برگردی.
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-start gap-3 rounded-xl border border-info/20 bg-info-soft p-4">
          <ShieldCheck
            size={19}
            className="mt-0.5 shrink-0 text-action-primary"
            aria-hidden="true"
          />
          <p className="text-label leading-7 text-text-secondary">
            این محتوا نمونه است و متن حقوقی نهایی محسوب نمی‌شود.
          </p>
        </div>

        <div className="mt-5 space-y-5 rounded-xl border border-border-decorative bg-white p-5">
          {SAMPLE_SECTIONS.map((section) => (
            <section key={section.title}>
              <h2 className="text-section-title font-bold text-text-primary">
                {section.title}
              </h2>
              <p className="mt-2 text-label leading-8 text-text-secondary">
                {section.body}
              </p>
            </section>
          ))}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-[180px_minmax(0,1fr)]">
          <Button
            type="button"
            variant="secondary"
            fullWidth
            startIcon={<ArrowRight size={16} aria-hidden="true" />}
            onClick={() => navigate(-1)}
          >
            بازگشت
          </Button>

          <Link
            to="/parent/signup"
            className="btn w-full"
            data-variant="primary"
            data-size="md"
            data-color="blue"
          >
            بازگشت به ثبت‌نام والد
          </Link>
        </div>
      </article>
    </ParentAuthLayout>
  );
}
"""

if __name__ == "__main__":
    main()
