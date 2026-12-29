import { Notice } from "@/components/ui/Notice";
import { useCallback, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, Megaphone, PenLine, Send } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useToastStore } from "@/store/ui/useToastStore";
import { requestForRole, workToken, WorkApiError } from "@/services/Collaboration/workApi";
import { LearningStudio } from "./LearningStudio";
import { uid, type LearningSection, type Material, type MediaRef } from "./model";

type Announcement = { id: string; title: string; body: string };
type Resource = {
  id: number;
  name: string;
  size: number;
  content_type: string;
  kind: "video" | "pdf" | "document" | "image" | "subtitle";
};
type LessonInput = {
  id: string;
  title: string;
  body?: string;
  caption?: string;
  chapter_id?: string;
  links?: string[];
};
type Lesson = LessonInput & { resources?: Resource[]; read_at?: string };
type Curriculum = {
  revision?: number;
  chapters?: LearningSection[];
  lessons?: Lesson[];
  announcements?: Announcement[];
};
type LearningCourse = { sections: LearningSection[]; materials: Material[] };
type LessonFiles = { uploads: File[]; removed: MediaRef[] };

interface Props {
  role: "employer" | "seeker";
  id: string;
  section: "lessons" | "announcements";
  editable?: boolean;
  readAnnouncements?: readonly string[];
  onReadAnnouncement?: (id: string) => void;
}

const learningKey = (role: Props["role"], id: string) => ["internship-learning", role, workToken(role), id] as const;
const learningPath = (role: Props["role"], id: string) => role === "employer"
  ? `/employer/internship-postings/${id}/learning`
  : `/job-seekers/internships/${id}/learning`;

export function useInternshipLearning(role: Props["role"], id: string, enabled = true, refetchInterval?: number) {
  const queryKey = learningKey(role, id);
  return useQuery({
    queryKey,
    queryFn: ({ signal }) => requestForRole<Curriculum>(role, learningPath(role, id), {
      signal: AbortSignal.any([signal, AbortSignal.timeout(30000)]),
    }),
    enabled: enabled && Boolean(queryKey[2]) && /^[1-9]\d*$/.test(id) && Number.isSafeInteger(Number(id)),
    retry: false,
    refetchInterval,
  });
}

const chapterPrefix = "chapter:";
const mediaRef = (resource: Resource): MediaRef => ({
  id: String(resource.id), name: resource.name, size: resource.size, type: resource.content_type,
});

function toLearningCourse(curriculum: Curriculum): LearningCourse {
  return {
    sections: (curriculum.chapters ?? []).map(chapter => ({
      ...chapter, id: chapterPrefix + chapter.id,
    })),
    materials: (curriculum.lessons ?? []).map(lesson => {
      const subtitle = lesson.resources?.find(resource => resource.kind === "subtitle");
      return {
        id: lesson.id,
        title: lesson.title,
        description: lesson.caption ?? "",
        content: lesson.body ?? "",
        sectionId: lesson.chapter_id ? chapterPrefix + lesson.chapter_id : "general",
        kind: "mixed",
        links: lesson.links,
        resources: (lesson.resources ?? []).filter(resource => resource !== subtitle).map(resource => ({
          kind: resource.kind === "video" || resource.kind === "pdf" ? resource.kind : "file",
          media: mediaRef(resource),
        })),
        subtitles: subtitle && mediaRef(subtitle),
      };
    }),
  };
}

function curriculumInput(current: Curriculum, update?: LearningCourse) {
  return {
    revision: current.revision ?? 0,
    chapters: update
      ? update.sections.filter(chapter => chapter.id !== "general").map(({ id, title }) => ({
        id: id.startsWith(chapterPrefix) ? id.slice(chapterPrefix.length) : id, title,
      }))
      : current.chapters ?? [],
    lessons: update
      ? update.materials.map((lesson): LessonInput => ({
        id: lesson.id, title: lesson.title, body: lesson.content, caption: lesson.description, links: lesson.links,
        chapter_id: lesson.sectionId?.startsWith(chapterPrefix)
          ? lesson.sectionId.slice(chapterPrefix.length)
          : undefined,
      }))
      : (current.lessons ?? []).map(({ id, title, body, caption, chapter_id, links }) => ({
        id, title, body, caption, chapter_id, links,
      })),
    announcements: (current.announcements ?? []).map(({ id, title, body }) => ({ id, title, body })),
  };
}

export function LiveInternshipLearning({ role, id, section, editable = false, readAnnouncements, onReadAnnouncement }: Props) {
  const token = workToken(role);
  const client = useQueryClient();
  const key = learningKey(role, id);
  const path = learningPath(role, id);
  const valid = Boolean(token) && /^[1-9]\d*$/.test(id) && Number.isSafeInteger(Number(id));
  const canEdit = role === "employer" && editable;
  const course = useInternshipLearning(role, id, valid);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const showToast = useToastStore(state => state.showToast);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);

  const getResourceUrl = useCallback(async (resourceId: string) => {
    const { url } = await requestForRole<{ url: string }>(role, `${path}/resources/${encodeURIComponent(resourceId)}`);
    const target = new URL(url, window.location.origin);
    if (!["http:", "https:"].includes(target.protocol) || target.username || target.password) {
      throw new Error("نشانی دریافت فایل معتبر نیست.");
    }
    return target.href;
  }, [path, role]);

  async function run(operation: (current: Curriculum) => Promise<void>) {
    if (lock.current) return false;
    const current = client.getQueryData<Curriculum>(key);
    if (!current) return false;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await client.cancelQueries({ queryKey: key });
      await operation(current);
      return true;
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "انجام عملیات ناموفق بود.");
      return false;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  async function save(input: ReturnType<typeof curriculumInput>) {
    const next = await requestForRole<Curriculum>(role, path, {
      method: "PUT", body: JSON.stringify(input),
    });
    client.setQueryData(key, next);
  }

  function change(update: (draft: LearningCourse) => void) {
    return run(async current => {
      const draft = toLearningCourse(current);
      update(draft);
      await save(curriculumInput(current, draft));
    });
  }

  function saveLesson(lesson: Material, files: LessonFiles) {
    return run(async current => {
      const draft = toLearningCourse(current);
      const index = draft.materials.findIndex(item => item.id === lesson.id);
      if (index < 0) draft.materials.push(lesson);
      else draft.materials[index] = lesson;
      await save(curriculumInput(current, draft));

      const failed: string[] = [];
      const lessonPath = `${path}/lessons/${encodeURIComponent(lesson.id)}`;
      for (const file of files.uploads) {
        const form = new FormData();
        form.append("file", file);
        try {
          const resource = await requestForRole<Resource>(role, `${lessonPath}/resources`, {
            method: "POST", body: form, signal: AbortSignal.timeout(300000),
          });
          updateLesson(lesson.id, item => ({ ...item, resources: [...(item.resources ?? []), resource] }));
        } catch {
          failed.push(`بارگذاری «${file.name}»`);
        }
      }
      // Keep the previous subtitle or resource if any replacement upload failed.
      if (!failed.length) {
        for (const resource of files.removed) {
          try {
            await requestForRole<void>(role, `${path}/resources/${encodeURIComponent(resource.id)}`, { method: "DELETE" });
            updateLesson(lesson.id, item => ({
              ...item, resources: item.resources?.filter(file => String(file.id) !== resource.id),
            }));
          } catch {
            failed.push(`حذف «${resource.name}»`);
          }
        }
      }
      if (failed.length) {
        setError(`درس ذخیره شد، اما عملیات فایل‌ها کامل نشد. عملیات ناموفق: ${failed.join("، ")}.`);
        await course.refetch();
      }
    });
  }

  function updateLesson(id: string, update: (lesson: Lesson) => Lesson) {
    client.setQueryData<Curriculum>(key, current => current && ({
      ...current, lessons: current.lessons?.map(lesson => lesson.id === id ? update(lesson) : lesson),
    }));
  }

  function markRead(id: string) {
    void run(async () => {
      const lesson = await requestForRole<Lesson>(role, `${path}/lessons/${encodeURIComponent(id)}/read`, { method: "PUT" });
      updateLesson(id, current => ({ ...current, read_at: lesson.read_at }));
    });
  }

  if (!valid) return <Notice tone="error">شناسه دوره یا حساب کاربری معتبر نیست.</Notice>;
  if (role === "seeker" && course.error instanceof WorkApiError && course.error.status === 409) {
    return <Notice>{section === "lessons" ? "محتوای آموزشی" : "اطلاعیه‌ها"} پس از شروع دوره در دسترس است.</Notice>;
  }
  const errorMessage = error || course.error?.message;
  if (course.isPending) return <p className="it-box" role="status">در حال دریافت محتوا…</p>;

  return (
    <div className="space-y-4">
      {errorMessage && (
        <Notice tone="error">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <span className="min-w-0 break-words">{errorMessage}</span>
            <Button type="button" variant="text" disabled={busy || course.isFetching} onClick={async () => {
              const result = await course.refetch();
              if (result.isSuccess) setError("");
            }}>{course.data ? "دریافت آخرین نسخه" : "تلاش مجدد"}</Button>
          </div>
        </Notice>
      )}
      {course.data && section === "lessons" && (
        <LearningStudio
          key={role + ":" + id}
          course={toLearningCourse(course.data)}
          role={role}
          edit={canEdit}
          busy={busy || course.isFetching}
          read={(course.data.lessons ?? []).filter(lesson => lesson.read_at).map(lesson => lesson.id)}
          mark={role === "seeker" ? markRead : undefined}
          change={canEdit ? change : undefined}
          remote={{ url: getResourceUrl, save: saveLesson }}
        />
      )}
      {course.data && section === "announcements" && (
        <div className={canEdit ? "it-announcements it-announcements-manage" : "it-announcements"}>
          <section className="it-announcement-board">
            <header className="it-announcement-heading"><span><Megaphone size={21} aria-hidden="true"/></span><h2>{canEdit ? "اطلاعیه‌های منتشرشده" : "تابلوی اطلاعیه‌ها"}</h2></header>
            {!course.data.announcements?.length && <p className="it-announcement-empty">هنوز اطلاعیه‌ای منتشر نشده است.</p>}
            {[...(course.data.announcements ?? [])].reverse().map(entry => {
              const unread = readAnnouncements && !readAnnouncements.includes(entry.id);
              return <details className="it-announcement-entry" key={entry.id} onToggle={event => {
                if (event.currentTarget.open && unread) onReadAnnouncement?.(entry.id);
              }}>
                <summary>
                  <span className="it-announcement-title"><bdi>{entry.title}</bdi>{unread && <span className="it-announcement-new">جدید</span>}</span>
                  <ChevronDown size={18} aria-hidden="true"/>
                </summary>
                <p dir="auto">{entry.body}</p>
              </details>;
            })}
          </section>
          {canEdit && (
            <form className="it-announcement-editor" onSubmit={async event => {
              event.preventDefault();
              if (!title.trim() || !body.trim()) return;
              const saved = await run(async current => {
                const input = curriculumInput(current);
                input.announcements.push({ id: uid(), title: title.trim(), body: body.trim() });
                await save(input);
              });
              if (saved) {
                setTitle("");
                setBody("");
                showToast({ tone: "success", title: "اطلاعیه منتشر شد." });
              }
            }}>
              <header className="it-announcement-heading"><span><PenLine size={20} aria-hidden="true"/></span><h2>اطلاعیه جدید</h2></header>
              <fieldset disabled={busy || course.isFetching} className="space-y-3">
                <label className="ls-field">عنوان<input value={title} onChange={event => setTitle(event.target.value)} maxLength={255} required /></label>
                <label className="ls-field">متن<textarea value={body} onChange={event => setBody(event.target.value)} maxLength={10000} required /></label>
                <div className="flex justify-center">
                  <Button type="submit" startIcon={<Send size={16}/>} disabled={!title.trim() || !body.trim()}>انتشار اطلاعیه</Button>
                </div>
              </fieldset>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
