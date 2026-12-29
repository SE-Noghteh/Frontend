import { ArrowRight, Check, FileCheck } from "lucide-react";
import { Link } from "react-router-dom";
import "./agreementStudio.css";
export function ExecutionHero({title,role,internship=false,back}: {title:string;role:"employer"|"seeker"|"parent";internship?:boolean;back?:string}) {
 return <div className="ag-hero"><div><Link className="ag-back" to={back??`/${role}/${internship?"internships":"collabs"}`}><ArrowRight size={16}/>{internship?"کارآموزی‌ها":"همکاری‌ها"}</Link><h1>{internship?"اجرای کارآموزی":"اجرای همکاری"}</h1><p>{title}</p></div><div className="ag-hero-art" aria-hidden="true"><div className="ag-orbit"/><span><FileCheck size={40}/></span><i><Check size={18}/></i></div></div>;
}
