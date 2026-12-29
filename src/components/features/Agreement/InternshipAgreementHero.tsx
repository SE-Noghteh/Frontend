import { ArrowRight, Check, FileCheck } from "lucide-react";
import { Link } from "react-router-dom";
import "./agreementStudio.css";
export function InternshipAgreementHero({title,role,back,internship=true}:{title:string;role:"employer"|"seeker"|"parent";back?:string;internship?:boolean}) {
 return <div className="ag-hero"><div><Link className="ag-back" to={back??`/${role}/agreements`}><ArrowRight size={16}/> بازگشت</Link><h1>تنظیم قرارداد</h1><p>{title}{internship?" · کارآموزی":""}</p></div><div className="ag-hero-art" aria-hidden="true"><div className="ag-orbit"/><span><FileCheck size={40}/></span><i><Check size={18}/></i></div></div>;
}
