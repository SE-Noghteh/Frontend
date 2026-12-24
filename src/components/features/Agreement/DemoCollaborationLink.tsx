import { Link } from "react-router-dom";
import { ArrowLeft, FlaskConical } from "lucide-react";
import { listDemoCollaborations, demoPath } from "./demoDraftStorage";
import type { Role } from "./model";
export default function DemoCollaborationLink({role}:{role:Role}) {
  const drafts=listDemoCollaborations(role);
  if(!drafts.length)return null;
  return <div dir="rtl" className="grid gap-3">{drafts.map(({id,draft})=><div key={id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-blue bg-white p-4"><div><p className="flex items-center gap-2 font-bold text-blue"><FlaskConical size={18}/> همکاری آزمایشی</p><p className="mt-1 text-caption text-text-secondary">{draft.title}</p></div><Link className="flex cursor-pointer items-center gap-2 rounded-xl bg-blue px-4 py-2.5 text-label font-bold text-white" to={demoPath(role,true,id)}>ادامه همکاری <ArrowLeft size={16}/></Link></div>)}</div>;
}
