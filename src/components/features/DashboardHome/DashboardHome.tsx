import { RecommendationReasons } from "@/components/features/SeekerAds/RecommendationReasons";
import type { SeekerAd } from "@/types/Seeker/seeker";
import { ArrowLeft, CalendarDays, ChevronLeft, Clock3, type LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import { formatJalaliDate } from "@/utils/formatToman";
import "./dashboardHome.css";

export type HomeTone = "pink" | "blue" | "gray" | "green" | "yellow";
export type HomeStat = { label: string; value: string; caption: string; icon: LucideIcon; tone: HomeTone; to?: string };
export type HomeItem = { key: string; title: string; subtitle: string; to: string; badge?: string; recommendationReasons?: SeekerAd["recommendationReasons"]; icon?: LucideIcon; tone?: HomeTone; action?: string };
export type HomeDeadline = { key: string; title: string; label: string; date: string; to: string };
export const numberText = (n: number) => n.toLocaleString("fa-IR");
export const countText = (n: number | undefined) => n === undefined ? "—" : numberText(n);
export function tehranDay(value = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {timeZone:"Asia/Tehran", year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(value);
  return ["year","month","day"].map(key=>parts.find(p=>p.type===key)?.value??"").join("-");
}
function dayKey(value: string) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? tehranDay(date) : "";
}
export function upcomingDeadlines(items: HomeDeadline[]) {
  return items.filter(x => dayKey(x.date) && dayKey(x.date) >= tehranDay()).sort((a,b)=>dayKey(a.date).localeCompare(dayKey(b.date))).slice(0,5);
}
export function HomeHero({name,firstTime,subtitle,primary,secondary,role}:{name:string;firstTime:boolean;subtitle:string;primary:{label:string;to:string};secondary:{label:string;to:string};role:"seeker"|"employer"}) {
  const now = new Intl.DateTimeFormat("fa-IR-u-ca-persian",{dateStyle:"long",timeZone:"Asia/Tehran"}).format(new Date());
  return <section className="dh-hero" aria-label="خوش‌آمدگویی">
    <div aria-hidden="true" className={`dh-art dh-art-${role}`}><i/><i/><i/><b/><b/></div>
    <div className="dh-hero-content"><span className="dh-date"><CalendarDays size={14}/>{now}</span><h1>{firstTime ? "خوش آمدید" : "سلام"}{name ? `، ${name}` : ""}</h1><p>{subtitle}</p><div className="dh-hero-links"><Link className="dh-primary" to={primary.to}>{primary.label}<ArrowLeft size={16}/></Link><Link className="dh-secondary" to={secondary.to}>{secondary.label}<ChevronLeft size={16}/></Link></div></div>
  </section>;
}
export function HomeStats({stats}:{stats:HomeStat[]}) {
  return <div className="dh-stats">{stats.map(({label,value,caption,icon:Icon,tone,to})=>{const content=<><div className="dh-stat-top"><span>{label}</span><span className="dh-stat-icon"><Icon size={19}/></span></div><strong>{value}</strong><small>{caption}</small></>;return to?<Link key={label} to={to} className={`dh-stat dh-${tone}`}>{content}</Link>:<article key={label} className={`dh-stat dh-${tone}`}>{content}</article>;})}</div>;
}
export function HomePanel({title,icon:Icon,link,children}:{title:string;icon:LucideIcon;link?:{label:string;to:string};children:ReactNode}) {
  return <section className="dh-panel"><div className="dh-panel-header"><h2><Icon size={18}/>{title}</h2>{link&&<Link to={link.to}>{link.label}<ChevronLeft size={15}/></Link>}</div>{children}</section>;
}
export function HomeList({items,empty}:{items:HomeItem[];empty:string}) {
  return items.length?<ul className="dh-list">{items.map(({key,title,subtitle,to,badge,recommendationReasons,icon:Icon=Clock3,tone="blue"})=><li key={key}><Link to={to}><span className={`dh-row-icon dh-${tone}`}><Icon size={18}/></span><span className="dh-row-text"><strong>{title}</strong><small>{subtitle}</small><RecommendationReasons reasons={recommendationReasons}/></span>{badge&&<span className="dh-badge">{badge}</span>}<ChevronLeft className="dh-row-arrow" size={15}/></Link></li>)}</ul>:<p className="dh-empty">{empty}</p>;
}
export function HomeActions({items,loading,error,firstTime,starter}:{items:HomeItem[];loading:boolean;error:boolean;firstTime:boolean;starter:HomeItem[]}) {
  if(firstTime) return <HomePanel title="شروع کار" icon={CalendarDays}><HomeList items={starter} empty=""/></HomePanel>;
  return <section className="dh-actions-section"><h2>نیازمند اقدام و پیگیری</h2>{loading&&!items.length?<p className="dh-empty" role="status">در حال دریافت کارهای شما...</p>:items.length?<div className="dh-actions">{items.slice(0,6).map(({key,title,subtitle,to,icon:Icon=Clock3,tone="yellow",action="مشاهده"})=><article key={key} className="dh-action"><div><span className={`dh-row-icon dh-${tone}`}><Icon size={17}/></span><span className="dh-row-text"><strong>{title}</strong><small>{subtitle}</small></span></div><Link to={to}>{action}<ChevronLeft size={15}/></Link></article>)}</div>:<p className="dh-empty">{error?"وضعیت کارهای نیازمند اقدام به‌طور کامل دریافت نشد.":"در حال حاضر اقدامی از طرف شما لازم نیست."}</p>}</section>;
}
export function HomeDeadlines({items,loading,error,calendar}:{items:HomeDeadline[];loading:boolean;error:boolean;calendar:string}) {
  const rows=upcomingDeadlines(items);
  return <HomePanel title="مهلت‌های پیش‌رو" icon={CalendarDays} link={{label:"تقویم",to:calendar}}>{rows.length?<ul className="dh-list dh-deadlines">{rows.map(x=><li key={x.key}><Link to={x.to}><span className="dh-day"><CalendarDays size={14}/><small>{formatJalaliDate(dayKey(x.date))}</small></span><span className="dh-row-text"><strong>{x.title}</strong><small>{x.label}</small></span><ChevronLeft size={15}/></Link></li>)}</ul>:<p className="dh-empty">{loading?"در حال دریافت زمان‌بندی...":error?"مهلت‌ها به‌طور کامل دریافت نشدند.":"مهلت پیش‌رویی در همکاری‌های شما ثبت نشده است."}</p>}</HomePanel>;
}
export function HomeLoadNotice({error,onRetry}:{error:boolean;refreshing:boolean;onRetry:()=>void}) {
  return error?<div className="dh-notice" role="alert"><span>بخشی از اطلاعات دریافت نشد. اطلاعات ناموجود با خط تیره نمایش داده می‌شوند.</span><button type="button" onClick={onRetry}>تلاش مجدد</button></div>:null;
}
