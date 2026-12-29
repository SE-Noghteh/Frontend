import {
  Camera,
  CircleStop,
  Trash2,
  Upload,
  Video,
} from "lucide-react";
import {
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import { Button } from "@/components/ui/Button";

interface IdentityVideoCaptureProps {
  file: File | string | null;
  onChange: (file: File | null) => void;
  error?: string;
  required?: boolean;
  title?: string;
  showLabel?: boolean;
  minSeconds?: number;
  allowWebmUpload?: boolean;
  filePrefix?: string;
  confirmed?: boolean;
  onConfirm?: () => void;
}

const MAX_SECONDS = 20;

export function IdentityVideoCapture({
  file,
  onChange,
  error,
  required = true,
  title = "ویدئوی رضایت والد",
  showLabel = true,
  minSeconds = 1,
  allowWebmUpload = true,
  filePrefix = "parent-consent",
  confirmed,
  onConfirm,
}: IdentityVideoCaptureProps) {
  const inputId = useId();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef =
    useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const mounted = useRef(true);
  const startTime = useRef(0);
  const stopTimer = useRef<number | undefined>(undefined);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [cameraError, setCameraError] =
    useState<string | null>(null);
  const [previewUrl, setPreviewUrl] =
    useState<string | null>(null);

  const stopStream = () => {
    streamRef.current?.getTracks().forEach((track) =>
      track.stop(),
    );
    streamRef.current = null;

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setCameraOpen(false);
  };

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      window.clearTimeout(stopTimer.current);
      const recorder = recorderRef.current;
      if (recorder?.state === "recording") { recorder.onstop = null; recorder.stop(); }
      streamRef.current?.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }

    if (typeof file === "string") { setPreviewUrl(file); return; }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!recording) return;

    const timer = window.setInterval(() => {
      setSeconds(Math.min(MAX_SECONDS, Math.floor((Date.now() - startTime.current) / 1000)));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [recording]);

  const openCamera = async () => {
    setCameraError(null);

    if (
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setCameraError(
        "مرورگر این دستگاه ضبط ویدئو را پشتیبانی نمی‌کند؛ فایل ویدئو را بارگذاری کن.",
      );
      return;
    }

    try {
      const stream =
        await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });

      if (!mounted.current) { stream.getTracks().forEach(track=>track.stop()); return; }
      streamRef.current = stream;
      setCameraOpen(true);

      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(()=>undefined);
        }
      });
    } catch {
      setCameraError(
        "دسترسی دوربین یا میکروفن داده نشد.",
      );
    }
  };

  const startRecording = () => {
    const stream = streamRef.current;
    if (!stream) return;

    chunksRef.current = [];
    setSeconds(0);

    try {
      const formats = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
      const mimeType = formats.find(type => MediaRecorder.isTypeSupported(type));
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      recorder.ondataavailable = event => { if (event.data.size) chunksRef.current.push(event.data); };
      recorder.onstop = () => {
        window.clearTimeout(stopTimer.current);
        if (!mounted.current) return;
        const type = (recorder.mimeType || "video/webm").split(";")[0];
        const blob = new Blob(chunksRef.current, { type });
        const elapsed = (Date.now() - startTime.current)/1000;
        if (elapsed < minSeconds - 0.1) setCameraError("زمان ویدئو کوتاه است؛ دوباره ضبط کنید.");
        else if (!blob.size || blob.size > 50*1024*1024) setCameraError("حجم ویدئو معتبر نیست؛ حداکثر ۵۰ مگابایت.");
        else onChange(new File([blob], `${filePrefix}-${Date.now()}.${type === "video/mp4" ? "mp4" : "webm"}`, { type }));
        setRecording(false);
        stopStream();
      };
      recorderRef.current = recorder;
      startTime.current = Date.now();
      recorder.start();
      setRecording(true);
      stopTimer.current = window.setTimeout(()=>{if(recorder.state==="recording") recorder.stop();},MAX_SECONDS*1000);
    } catch {
      setCameraError("ضبط ویدئو شروع نشد؛ دوباره تلاش کنید یا فایل را بارگذاری کنید.");
      stopStream();
    }
  };

  const stopRecording = () => {
    const recorder = recorderRef.current;
    if (recorder?.state === "recording") {
      recorder.stop();
    }
  };

  function selectFile(next: File | undefined) {
    if (!next) return;
    const types = ["video/mp4", "video/quicktime", ...(allowWebmUpload ? ["video/webm"] : [])];
    if (!types.includes(next.type)) { setCameraError("فرمت فایل ویدئو مجاز نیست."); return; }
    if (!next.size || next.size > 50 * 1024 * 1024) { setCameraError("حجم ویدئو باید حداکثر ۵۰ مگابایت باشد."); return; }
    setCameraError(null);
    onChange(next);
  }
  const limits = `${minSeconds.toLocaleString("fa-IR")} تا ۲۰ ثانیه؛ MP4/MOV${allowWebmUpload ? "/WebM" : ""} تا ۵۰ مگابایت.`;

  if (file && previewUrl) {
    return (
      <div className="space-y-2">
        <div>
          {showLabel && <p className="text-label font-medium text-text-primary">
            {title}{" "}
            {required ? (
              <span className="text-error">*</span>
            ) : (
              <span className="text-caption font-normal text-text-secondary">
                (در صورت نیاز)
              </span>
            )}
          </p>}
          <p className="mt-1 text-caption text-text-secondary">
            {limits}
          </p>
        </div>

        <div
          className={`overflow-hidden rounded-xl border ${
            error
              ? "border-error"
              : "border-ocean-7"
          }`}
        >
          <video
            src={previewUrl}
            controls
            className="aspect-video w-full bg-ocean-1 object-contain"
          />

          <div className="flex items-center justify-between gap-3 bg-white p-3">
            <div className="min-w-0">
              <p
                dir="ltr"
                className="truncate text-start text-caption font-bold text-text-primary"
              >
                {typeof file === "string" ? "ویدئوی ثبت‌شده" : file.name}
              </p>
              <p className="text-caption text-text-secondary">
                {typeof file === "string" ? "ویدئوی موجود" : `${(file.size / 1024 / 1024).toFixed(2)} مگابایت`}
              </p>
            </div>

            <Button
              type="button"
              size="icon"
              variant="text"
              color="error"
              aria-label="حذف ویدئو"
              onClick={() => onChange(null)}
            >
              <Trash2 size={18} />
            </Button>
          </div>
        </div>

        {onConfirm && <Button type="button" fullWidth variant={confirmed ? "secondary" : "primary"} disabled={confirmed} onClick={onConfirm}>{confirmed ? "ویدئو تأیید شد" : "مشاهده کردم؛ تأیید ویدئو"}</Button>}
        {cameraError && <p role="alert" className="text-caption text-error">{cameraError}</p>}
        {error ? (
          <p className="text-caption text-error">
            {error}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div>
        {showLabel && <p className="text-label font-medium text-text-primary">
          {title}{" "}
          {required ? (
            <span className="text-error">*</span>
          ) : (
            <span className="text-caption font-normal text-text-secondary">
              (در صورت نیاز)
            </span>
          )}
        </p>}
        <p className="mt-1 text-caption leading-6 text-text-secondary">
          {limits}
        </p>
      </div>

      {cameraOpen ? (
        <div className="overflow-hidden rounded-xl border border-ocean-7 bg-ocean-1">
          <div className="relative aspect-video">
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="h-full w-full -scale-x-100 object-cover"
            />

            {recording ? (
              <span className="absolute end-3 top-3 rounded-full bg-error px-3 py-1 text-caption font-bold text-white">
                در حال ضبط · {seconds} ثانیه
              </span>
            ) : null}
          </div>

          <div className="flex justify-center gap-2 bg-white p-3">
            {recording ? (
              <Button
                type="button"
                color="error"
                startIcon={<CircleStop size={17} />}
                disabled={seconds < minSeconds}
                onClick={stopRecording}
              >
                توقف و ذخیره
              </Button>
            ) : (
              <Button
                type="button"
                startIcon={<Camera size={17} />}
                onClick={startRecording}
              >
                شروع ضبط
              </Button>
            )}

            {!recording ? (
              <Button
                type="button"
                variant="secondary"
                onClick={stopStream}
              >
                بستن دوربین
              </Button>
            ) : null}
          </div>
        </div>
      ) : (
        <div
          className={`grid gap-2 rounded-xl border border-dashed p-4 sm:grid-cols-2 ${
            error
              ? "border-error bg-error-soft/30"
              : "border-ocean-blue"
          }`}
        >
          <label
            htmlFor={inputId}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-info-soft px-3 py-3 text-label font-bold text-action-primary transition hover:bg-ocean-8"
          >
            <Upload size={18} aria-hidden="true" />
            بارگذاری ویدئو
          </label>

          <button
            type="button"
            onClick={openCamera}
            className="flex items-center justify-center gap-2 rounded-lg border border-ocean-7 bg-white px-3 py-3 text-label font-bold text-action-primary transition hover:bg-info-soft"
          >
            <Video size={18} aria-hidden="true" />
            ضبط با دوربین
          </button>
        </div>
      )}

      <input
        id={inputId}
        hidden
        type="file"
        accept={allowWebmUpload ? "video/mp4,video/quicktime,video/webm" : "video/mp4,video/quicktime,.mp4,.mov"}
        onChange={event => {selectFile(event.target.files?.[0]);event.target.value="";}}
      />

      {cameraError ? (
        <p className="text-caption text-error">
          {cameraError}
        </p>
      ) : null}

      {error ? (
        <p className="text-caption text-error">{error}</p>
      ) : null}
    </div>
  );
}
