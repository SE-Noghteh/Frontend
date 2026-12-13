

export const formatDateTime = (
    date: string | null | undefined
  ): string => {
    if (!date) return "—";
  
    const parsedDate = new Date(date);
  
    if (Number.isNaN(parsedDate.getTime())) return "—";
  
    return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(parsedDate);
  };
  
 
  export const formatGender = (
    gender: string | null | undefined
  ): string => {
    const values: Record<string, string> = {
      male: "مرد",
      female: "زن",
    };
  
    return gender ? values[gender.toLowerCase()] ?? gender : "—";
  };
  
  
  export const formatSignupStatus = (
    status: string | null | undefined
  ): string => {
    const values: Record<string, string> = {
      pending: "در انتظار بررسی",
      approved: "تأیید شده",
      rejected: "رد شده",
      completed: "تکمیل شده",
      incomplete: "ناقص",
    };
  
    return status ? values[status.toLowerCase()] ?? status : "—";
  };
  
 
  export const formatReviewStatus = (
    status: string | null | undefined
  ): string => {
    const values: Record<string, string> = {
      pending: "در انتظار بررسی",
      pending_review: "در انتظار بررسی",
      approved: "تأیید شده",
      rejected: "رد شده",
    };
  
    return status ? values[status.toLowerCase()] ?? status : "—";
  };
  
  
  export const formatParentRelationship = (
    relationship: string | null | undefined
  ): string => {
    const values: Record<string, string> = {
      mother: "مادر",
      father: "پدر",
    };
  
    return relationship
      ? values[relationship.toLowerCase()] ?? relationship
      : "—";
  };
  
 
  export const formatEmployerType = (
    type: string | null | undefined
  ): string => {
    const values: Record<string, string> = {
      individual: "حقیقی",
      legal: "حقوقی",
    };
  
    return type ? values[type.toLowerCase()] ?? type : "—";
  };
  
 
  export const formatDocumentKind = (
    kind: string | null | undefined
  ): string => {
    const values: Record<string, string> = {
      identity: "مدرک هویتی",
      video: "ویدئوی احراز هویت",
      "consent-video": "ویدئوی رضایت‌نامه",
      "business-license": "مجوز کسب‌وکار",
      establishment: "مدرک تأسیس",
      "activity-license": "مجوز فعالیت",
      authorization: "مدرک نمایندگی یا مجوز",
    };
  
    return kind ? values[kind.toLowerCase()] ?? kind : "—";
  };
  
 
  export const formatDocumentList = (
    documents: string[] | null | undefined
  ): string => {
    if (!documents?.length) return "مدرکی ثبت نشده است";
  
    return documents.map(formatDocumentKind).join("، ");
  };