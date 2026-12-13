
type AuthImageRole = "jobseeker" | "employer" | "parent" | "admin";

interface AuthImageContent {
  image: string;
  badge: string | null;
  title: string[];
  description: string;
  rightNote: string;
  leftNote: string;
}

const content = {
  jobseeker: {
    image: "/images/login-images/jobseeker-auth-photo.webp",
    badge: "یک شروع تازه، یک راه تازه",
    title: ["استعدادت را بشناس،", "راه خودت را بساز."],
    description: "از اولین مهارت تا اولین تجربه کاری، زدلنسر کنار توست.",
    rightNote: "ویژه ۱۵ تا ۲۲ سال",
    leftNote: "یادگیری · تجربه · رشد",
  },

  employer: {
    image: "/images/login-images/employer-auth-photo.webp",
    badge: null,
    title: ["یک همکاری خوب،", "با اعتماد آغاز می‌شود."],
    description:
      "کنار استعدادهای جوان، فرصت‌های روشن بسازید؛ با مسیری شفاف و مسئولانه.",
    rightNote: "",
    leftNote: "بررسی روشن · اطلاعات خصوصی · همکاری مسئولانه",
  },

  parent: {
    image: "/images/login-images/jobseeker-auth-photo.webp",
    badge: "ویژه والدین و سرپرستان",
    title: ["کنار نوجوانت،", "با آرامش."],
    description:
      "با کد دعوت وصل شو؛ پروژه‌ها، رضایت‌ها و اعلان‌های ضروری را یکجا ببین.",
    rightNote: "حساب والد",
    leftNote: "دعوت · رضایت · اطلاع",
  },

  admin: {
    image: "/images/login-images/employer-auth-photo.webp",
    badge: "ویژه مدیران سیستم",
    title: ["مدیریت هوشمند،", "نظارت دقیق."],
    description:
      "به پنل مدیریت زدلنسر وارد شوید و بخش‌های مختلف سامانه را مدیریت کنید.",
    rightNote: "مدیریت سامانه",
    leftNote: "نظارت · مدیریت · امنیت",
  },
} satisfies Record<AuthImageRole, AuthImageContent>;

export function AuthImagePanel({
  userType,
}: {
  userType: AuthImageRole;
}) {
  const item = content[userType];

  return (
    <div
      className={`auth-image-panel auth-image-panel--${userType}`}
      dir="rtl"
    >
      <img
        src={item.image}
        alt=""
        aria-hidden="true"
        className="auth-image-photo"
      />

      <div
        className="auth-image-shade"
        aria-hidden="true"
      />

      <div className="auth-image-copy">
        {item.badge && (
          <span className="auth-image-badge">
            {item.badge}
          </span>
        )}

        <p className="auth-image-title">
          {item.title.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </p>

        <p className="auth-image-description">
          {item.description}
        </p>

        <div className="auth-image-notes">
          <span>{item.rightNote}</span>
          <span>{item.leftNote}</span>
        </div>
      </div>
    </div>
  );
}
