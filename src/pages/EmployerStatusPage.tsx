import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/Button";

// فعلاً داده‌ها رو mock کردیم. بعداً از بک می‌خونیم.
const mockData = {
  trackingCode: "EMP-REV-00042",
  submitDate: "۱۴۰۵/۸/۰۵",
  status: "needs_correction", // "pending" | "approved" | "needs_correction" | "max_attempts"
  userType: "شخص حقیقی",
  name: "نگار محمدی",
  nationalId: "1234567890",
  province: "تهران",
  city: "تهران",
  gender: "زن",
  birthDate: "۱۳۸۰/۱۰/۱۰",
  correctionItems: [
    { id: 1, title: "نام و نام خانوادگی", description: "نام و نام خانوادگی مطابقت ندارد", status: "needs_fix" },
    { id: 2, title: "تصویر روی کارت ملی", description: "تصویر واضح نیست", status: "needs_fix" },
    { id: 3, title: "نشانی کامل محل سکونت", description: "آدرس با کد پستی همخوانی ندارد", status: "needs_fix" },
  ]
};

export function EmployerStatusPage() {
  const navigate = useNavigate();
  const { status, trackingCode, submitDate, userType, name, correctionItems } = mockData;

  // تعیین رنگ و متن وضعیت
  const getStatusConfig = () => {
    switch (status) {
      case "pending": return { text: "در حال بررسی", color: "bg-blue-50 text-blue-700 border-blue-200" };
      case "approved": return { text: "تایید شده", color: "bg-green-50 text-green-700 border-green-200" };
      case "needs_correction": return { text: "نیاز به اصلاح", color: "bg-red-50 text-red-700 border-red-200" };
      case "max_attempts": return { text: "محدودیت ارسال", color: "bg-orange-50 text-orange-700 border-orange-200" };
      default: return { text: "نامشخص", color: "bg-gray-50 text-gray-700" };
    }
  };
  const statusConfig = getStatusConfig();

  return (
    <div className="min-h-screen bg-gray-50 flex justify-center py-10 px-4 font-vazirmatn" dir="rtl">
      <div className="w-full max-w-4xl flex flex-col gap-6">
        
        {/* هدر صفحه */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-[#262321]">
              {status === "approved" ? "خوش آمدید! می‌توانی وارد پنل شوی" : 
               status === "needs_correction" ? "۳ مورد از اطلاعات نیاز به اصلاح دارد" :
               status === "pending" ? "پرونده در صف بررسی است" : "محدودیت ارسال مجدد"}
            </h1>
            <p className="text-sm text-gray-500 mt-2">
              {status === "approved" ? "از این به بعد با شماره موبایل و رمز عبور می‌توانی وارد شوی." :
               status === "needs_correction" ? "لطفاً موارد مشخص شده را اصلاح کنید." :
               status === "pending" ? "پس از تایید ادمین، از طریق پیامک به شما اطلاع داده می‌شود." :
               "تعداد دفعات مجاز برای اصلاح اطلاعات به پایان رسیده است."}
            </p>
          </div>
          <div className={`px-4 py-1.5 rounded-full text-sm font-bold border ${statusConfig.color}`}>
            {statusConfig.text}
          </div>
        </div>

        {/* اطلاعات پرونده */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 flex flex-col gap-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div className="flex flex-col gap-1">
              <span className="text-gray-500">کد پیگیری</span>
              <span className="font-bold text-[#262321]">{trackingCode}</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-gray-500">تاریخ ارسال</span>
              <span className="font-bold text-[#262321]">{submitDate}</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-gray-500">نوع کارفرما</span>
              <span className="font-bold text-[#262321]">{userType}</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-gray-500">نام</span>
              <span className="font-bold text-[#262321]">{name}</span>
            </div>
          </div>
        </div>

        {/* لیست موارد اصلاحی */}
        {status === "needs_correction" && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 flex flex-col gap-4">
            <h2 className="text-lg font-bold text-[#262321] mb-2">موارد نیازمند اصلاح</h2>
            
            <div className="flex flex-col divide-y divide-gray-100">
              {correctionItems.map((item) => (
                <div key={item.id} className="py-4 flex flex-col gap-1">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-red-600 flex items-center gap-2">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                      {item.title}
                    </span>
                  </div>
                  <span className="text-sm text-gray-500 mr-7">{item.description}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* راهنمای تلاش‌ها */}
        {status === "needs_correction" && (
          <div className="text-sm text-gray-500">
            این ارسال یک نوبت از ۵ نوبت اصلاح را مصرف می‌کند (نوبت ۲ از ۵).
          </div>
        )}

        {/* دکمه‌های عملیات */}
        <div className="flex flex-col gap-3 mt-2">
          {status === "approved" && (
            <Button onClick={() => navigate("/employer/dashboard")} className="w-full bg-green-600 hover:bg-green-700 text-white">
              ورود به داشبورد
            </Button>
          )}

          {status === "needs_correction" && (
            <Button onClick={() => navigate("/employer/correction")} className="w-full bg-[#1d3557] hover:bg-[#457b9d] text-white">
              شروع اصلاح اطلاعات
            </Button>
          )}

          {status === "max_attempts" && (
            <div className="bg-red-50 text-red-700 p-4 rounded-lg text-sm text-center">
              شما به حداکثر تعداد مجاز ارسال مجدد رسیده‌اید. برای پیگیری با پشتیبانی تماس بگیرید.
            </div>
          )}

          <Button variant="secondary" className="w-full border-[#457b9d] text-[#457b9d]">
            تماس با پشتیبانی
          </Button>
          <Button variant="secondary" className="w-full border-gray-300 text-gray-500">
            خروج از پرونده
          </Button>
        </div>

      </div>
    </div>
  );
}