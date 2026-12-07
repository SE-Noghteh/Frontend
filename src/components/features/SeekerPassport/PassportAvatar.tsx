import { Camera, Pencil, Trash2 } from "lucide-react";
import { useRef, useState, type ChangeEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { InitialAvatar } from "@/components/ui/InitialAvatar";

// Swagger currently exposes no profile image endpoint. This is intentionally
// device-local and account-scoped, not an uploaded or verified profile image.
const PREFIX = "zedlancer:seeker:passport-avatar:";
const MAX_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

function readPhoto(key?: string): string | null {
  if (!key) return null;
  try {
    const value = localStorage.getItem(key);
    return value?.startsWith("data:image/jpeg;base64,") ? value : null;
  } catch {
    return null;
  }
}

async function preparePhoto(file: File): Promise<string> {
  if (!IMAGE_TYPES.includes(file.type)) throw new Error("فرمت عکس باید JPG، PNG یا WebP باشد.");
  if (file.size === 0 || file.size > MAX_BYTES) throw new Error("حجم عکس باید بیشتر از صفر و حداکثر ۵ مگابایت باشد.");
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const side = Math.min(image.naturalWidth, image.naturalHeight);
    if (!side) throw new Error("عکس معتبر نیست.");
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = Math.min(side, 512);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("امکان آماده‌سازی عکس وجود ندارد.");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}

interface PassportAvatarProps {
  accountId?: string;
  name: string;
}

export function PassportAvatar({ accountId, name }: PassportAvatarProps) {
  const storageKey = accountId ? PREFIX + accountId : undefined;
  const [photo, setPhoto] = useState<string | null>(() => readPhoto(storageKey));
  const [draft, setDraft] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  function edit() {
    if (!storageKey) return;
    setDraft(photo);
    setError("");
    setOpen(true);
  }

  async function selectPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      setDraft(await preparePhoto(file));
    } catch (cause) {
      setError(cause instanceof Error && /^(فرمت|حجم)/.test(cause.message) ? cause.message : "عکس قابل خواندن نیست؛ فایل دیگری انتخاب کنید.");
    } finally {
      setBusy(false);
    }
  }

  function save() {
    if (!storageKey || busy) return;
    try {
      if (draft) localStorage.setItem(storageKey, draft);
      else localStorage.removeItem(storageKey);
      setPhoto(draft);
      setOpen(false);
    } catch {
      setError("ذخیره عکس در این مرورگر ممکن نیست. فضای ذخیره‌سازی یا تنظیمات مرورگر را بررسی کنید.");
    }
  }

  return <>
    <div className="relative w-fit rounded-full border-4 border-white bg-white">
      {photo ? <img src={photo} alt={`عکس پروفایل ${name}`} className="size-16 rounded-full object-cover"/> : <InitialAvatar name={name} role="seeker" className="size-16 text-card-title"/>}
      <button type="button" aria-label={photo ? "ویرایش عکس پروفایل" : "افزودن عکس پروفایل"} title={photo ? "ویرایش عکس پروفایل" : "افزودن عکس پروفایل"} disabled={!storageKey} onClick={edit} className="absolute -bottom-1 -end-1 grid size-7 place-items-center rounded-full border-2 border-white bg-blue text-white shadow-sm transition hover:bg-ocean-blue focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring disabled:opacity-50">
        {photo ? <Pencil size={13} aria-hidden="true"/> : <Camera size={14} aria-hidden="true"/>}
      </button>
    </div>
    <Dialog isOpen={open} title="عکس پروفایل" onClose={() => setOpen(false)} isDismissible={!busy}>
      <div className="flex flex-col gap-3" dir="rtl">
        <div className="flex justify-center">
          {draft ? <img src={draft} alt="پیش‌نمایش عکس پروفایل" className="size-24 rounded-full object-cover"/> : <InitialAvatar name={name} role="seeker" className="size-24 text-section-title"/>}
        </div>
        <p className="text-caption text-text-secondary">عکس فعلاً فقط در همین مرورگر و برای حساب شما ذخیره می‌شود و برای کارفرما قابل مشاهده نیست.</p>
        <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={selectPhoto} disabled={busy}/>
        <Button size="sm" variant="secondary" startIcon={<Camera size={16}/>} disabled={busy} onClick={() => inputRef.current?.click()}>{draft ? "تغییر عکس" : "انتخاب عکس"}</Button>
        <p className="text-caption text-text-secondary">JPG، PNG یا WebP · حداکثر ۵ مگابایت</p>
        {draft && <Button size="sm" variant="text" color="error" startIcon={<Trash2 size={15}/>} disabled={busy} onClick={() => { setDraft(null); setError(""); }}>حذف عکس</Button>}
        {error && <p role="alert" className="text-label text-error">{error}</p>}
        <div className="flex justify-end gap-2 border-t border-border-soft pt-3">
          <Button size="sm" variant="secondary" disabled={busy} onClick={() => setOpen(false)}>انصراف</Button>
          <Button size="sm" loading={busy} disabled={busy || draft === photo} onClick={save}>ذخیره</Button>
        </div>
      </div>
    </Dialog>
  </>;
}
