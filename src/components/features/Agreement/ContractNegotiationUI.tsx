import type { ReactNode } from "react";
import { Clock, ShieldCheck, LifeBuoy } from "lucide-react";
import { Link } from "react-router-dom";
export const contractRow=(label:string,value:ReactNode)=><div key={label}><dt>{label}</dt><dd className="break-words">{value}</dd></div>;
export function ContractFacts({children}:{children:ReactNode}){return <dl className="ag-contract-facts">{children}</dl>;}
export function ContractNotice({title,children}:{title:string;children?:ReactNode}){return <div className="ag-notice" role="status"><span className="ag-notice-icon"><Clock/></span><div><h3>{title}</h3>{children && <p>{children}</p>}</div></div>;}
export function ContractSummary({amount,children,ticket}:{amount:ReactNode;children:ReactNode;ticket:string}){return <><div className="ag-summary-top"><ShieldCheck size={23}/> خلاصه قرارداد</div><div className="ag-amount"><small>مبلغ توافق</small><strong>{amount}</strong></div>{children}<Link className="ag-btn secondary" to={ticket}><LifeBuoy size={17}/> پشتیبانی قرارداد</Link></>;}
