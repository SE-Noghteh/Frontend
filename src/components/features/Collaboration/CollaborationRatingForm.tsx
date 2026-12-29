import { useState, type ReactNode } from "react";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { WorkflowRating } from "@/services/Employer/agreementWorkflow";

export function CollaborationRatingForm({ title, value, onSubmit, renderCommentField, busy = false, maxLength = 1000 }: { title: string; value?: WorkflowRating; onSubmit?: (stars: number, comment: string) => boolean; renderCommentField?: (value: string, onChange: (value: string) => void) => ReactNode; busy?: boolean; maxLength?: number }) {
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState("");
  return <div className="flex min-w-0 flex-col gap-3 rounded-xl border border-border-soft p-4">
    <h3 className="font-bold text-label">{title}</h3>
    {value ? <><div aria-label={`${value.stars} از ۵ ستاره`} className="flex gap-1">{Array.from({length:5}, (_,i) => <Star key={i} size={20} className={i<value.stars ? "fill-green-2 text-green-2" : "text-border-soft"} />)}</div><div className="break-words whitespace-pre-wrap text-label leading-7">{value.comment}</div></> : onSubmit ? <form className="flex flex-col gap-3" onSubmit={e=>{e.preventDefault(); if(!busy && stars && comment.trim()) onSubmit(stars,comment.trim());}}>
      <div className="flex gap-2" role="group" aria-label="امتیاز از پنج ستاره">{Array.from({length:5},(_,i)=><button key={i} type="button" aria-label={`${i+1} ستاره`} aria-pressed={stars===i+1} disabled={busy} onClick={()=>setStars(i+1)} className="rounded-lg bg-green-7 p-2 text-green-2"><Star size={21} className={i<stars ? "fill-green-2" : ""}/></button>)}</div>
      {renderCommentField ? renderCommentField(comment, setComment) : <label className="flex flex-col gap-2 text-label">نظر شما<textarea required disabled={busy} maxLength={maxLength} rows={4} value={comment} onChange={e=>setComment(e.target.value)} className="w-full rounded-xl border border-border-soft p-3" placeholder="تجربه همکاری خود را بنویسید..."/></label>}
      <Button type="submit" fullWidth loading={busy} disabled={busy||!stars||!comment.trim()}>ثبت امتیاز و نظر</Button>
    </form> : <div className="text-label text-text-secondary">هنوز نظری ثبت نشده است.</div>}
  </div>;
}
