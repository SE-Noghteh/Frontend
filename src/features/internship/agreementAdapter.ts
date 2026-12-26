import { fieldValue, released, type Draft } from '@/components/features/Agreement/model';
import { clone, now, stagesOf, type Enrollment } from './model';
export function toAgreement(e:Enrollment):Draft {
 // Migrate only initial drafts from the previous manual-send workflow.
 const initial=e.phase==='draft'&&e.revision<=1&&!e.remarks.length&&!e.signatures.employer&&!e.signatures.seeker;
 if(e.negotiation)return initial&&e.negotiation.stage===0&&e.negotiation.turn==='employer'&&!e.negotiation.comments.length&&!e.negotiation.cancelled?{...e.negotiation,turn:'seeker',revision:1}:e.negotiation;
 const t=e.terms;
 const d:Draft={internship:{unpaid:t.payment==='unpaid'},title:t.title,generalOutput:t.description,versioned:t.versioned,terms:{amount:t.amount,start:t.start,end:t.end,hours:t.hours,payment:t.payment==='stages'?'milestones':'end'},milestones:stagesOf(t).map(s=>({...s,status:'pending',files:[],feedback:''})),stage:e.phase==='sign'?2:0,turn:e.phase==='parent'?'parent':(e.phase==='review'||initial)?'seeker':'employer',revision:initial?1:e.revision,comments:[],termsAccepted:['parent','sign'].includes(e.phase),signed:{employer:!!e.signatures.employer,seeker:!!e.signatures.seeker},parentRequired:e.minor,parentSigned:e.minor&&e.phase==='sign',cancelled:e.phase==='cancelled',funded:false,ratings:{},messages:e.chat.filter(m=>m.actor!=='parent').map(m=>({role:m.actor as 'employer'|'seeker',text:m.text}))};
 const keys:Record<string,string>={'عنوان':'title','اهداف و مسئولیت‌ها':'generalOutput','شروع':'start','پایان':'end','ساعت هفتگی':'hours','نحوه پرداخت':'payment','کمک‌هزینه کل':'amount','نسخه‌بندی':'versioned'};
 e.remarks.forEach(r=>{const match=/^مرحله (.+) — (.+)$/.exec(r.field);const i=match?Number(match[1].replace(/[۰-۹]/g,c=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c))))-1:-1;const stageKey:Record<string,string>={'عنوان':'title','خروجی':'output','معیار':'criteria','مهلت':'deadline','سهم':'percent'};const field=keys[r.field]??(match&&d.milestones[i]?d.milestones[i].id+':'+stageKey[match[2]]:r.field);d.comments.push({id:r.id,field,label:r.field,text:r.body,revision:r.revision,original:fieldValue(d,field),status:r.accepted===undefined?undefined:r.accepted?'accepted':'rejected',reason:r.response});});
 return d;
}
export function applyAgreement(e:Enrollment,d:Draft){
 e.negotiation=clone(d);e.terms={...e.terms,title:d.title,description:d.generalOutput,start:d.terms.start,end:d.terms.end,hours:d.terms.hours??e.terms.hours,amount:d.internship?.unpaid?0:d.terms.amount,payment:d.internship?.unpaid?'unpaid':d.terms.payment==='milestones'?'stages':'end',versioned:d.versioned,stages:d.versioned?d.milestones.map(m=>({id:m.id,title:m.title,output:m.output,criteria:m.criteria??'',deadline:m.deadline,percent:m.percent})):[]};
 e.revision=d.revision;e.remarks=d.comments.map(c=>({id:c.id,field:c.label,body:c.text,revision:c.revision,accepted:c.status===undefined?undefined:c.status==='accepted',response:c.reason}));
 e.signatures={employer:d.signed.employer?e.signatures.employer??now():undefined,seeker:d.signed.seeker?e.signatures.seeker??now():undefined};
 const existing=e.chat.filter(m=>m.actor!=='parent');const messages=d.messages??[];e.chat.push(...messages.slice(existing.length).map((m,i)=>({id:crypto.randomUUID()+i,actor:m.role,text:m.text,at:now()})));
 e.phase=d.cancelled?'cancelled':d.stage===3?(e.terms.payment==='unpaid'?'active':'fund'):d.stage===2?'sign':d.turn==='parent'?'parent':d.turn==='seeker'?'review':d.revision>1?'changes':'draft';
 if(d.stage===3&&!d.cancelled)e.signed=clone(e.terms);
}

// Execution uses the same draft as negotiation, while retaining the course record.
export function toExecution(e:Enrollment):Draft {
 const d=clone(toAgreement(e));
 d.stage=3; d.termsAccepted=true; d.signed={employer:true,seeker:true}; d.parentSigned=e.minor;
 d.funded=e.terms.payment==='unpaid'||e.phase!=='fund';
 d.ratings=clone(e.ratings);
 if(!e.negotiation || !d.milestones.some(m=>m.history?.length)) {
  d.milestones=stagesOf(e.signed??e.terms).map((s,i)=>{const h=e.deliveries[s.id]??[],last=h.at(-1);return {...s,status:i<e.stage?'approved':last?last.accepted===false?'revision':'submitted':'pending',files:last?.files.map(f=>f.name)??[],feedback:last?.feedback??'',history:h.map(v=>({at:v.at,files:v.files.map(f=>f.name),note:v.text,external:v.outside,review:v.accepted===undefined?undefined:{at:v.at,approved:v.accepted,feedback:v.feedback??''}}))};});
 }
 return d;
}
export function applyExecution(e:Enrollment,d:Draft){
 e.negotiation=clone(d);e.funded=d.funded?d.terms.amount:0;e.released=released(d);e.stage=d.milestones.filter(m=>m.status==='approved').length;e.ratings=clone(d.ratings);
 const existing=e.chat.filter(m=>m.actor!=='parent');e.chat.push(...(d.messages??[]).slice(existing.length).map(m=>({id:crypto.randomUUID(),actor:m.role,text:m.text,at:now()})));
 e.phase=!d.funded?'fund':(d.closedEarly||e.stage===d.milestones.length)?'complete':'active';if(e.phase==='complete')e.completedAt??=now();
}
