import { stepToman } from "@/utils/stepToman";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Dropdown } from "@/components/ui/Dropdown";
import type { MockBankAccount } from "@/types/Employer/finance";
import { useToastStore } from "@/store/ui/useToastStore";
import { formatToman } from "@/utils/formatToman";
import { amountInput, asciiDigits, formatAmount, isAmount } from "@/utils/mockFinance";
import { financeInput } from "./ParentTopUpDialog";
export function WithdrawDialog({onClose,balance,accounts,withdraw,add}:{onClose:()=>void;balance:number;accounts:MockBankAccount[];withdraw:(amount:number,id:string)=>boolean;add:(account:Omit<MockBankAccount,"id">)=>boolean}) {
  const toast=useToastStore(s=>s.showToast);
  const [raw,setRaw]=useState("");const [account,setAccount]=useState(accounts[0]?.label??"");const [newAccount,setNewAccount]=useState(false);const [suffix,setSuffix]=useState("");const [error,setError]=useState("");
  const ADD="+ افزودن حساب جدید";
  function saveAccount(){if(!/^\d{4}$/.test(suffix)){setError("چهار رقم آخر شبا را وارد کنید.");return;}const label=`شبا ···· ${suffix}`;if(accounts.some(a=>a.label===label)){setError("این حساب موجود است.");return;}if(add({label,last4:suffix})){setAccount(label);setNewAccount(false);setError("");}else setError("این حساب موجود است یا اطلاعات آن معتبر نیست.");}
  function submit(){const selected=accounts.find(a=>a.label===account);if(!isAmount(raw)||Number(raw)>balance){setError("مبلغ برداشت معتبر نیست یا موجودی کافی نیست.");return;}if(!selected||!withdraw(Number(raw),selected.id)){setError("حساب یا مبلغ را بررسی کنید.");return;}toast({tone:"success",title:"درخواست برداشت ثبت شد",description:"در انتظار بررسی"});onClose();}
  return <Dialog isOpen className="[&>div:first-child>button]:hidden!" title={newAccount?"افزودن حساب":"برداشت از کیف پول"} onClose={onClose}><div dir="rtl" className="flex flex-col gap-4">
    {newAccount?<><label className="flex flex-col gap-2 text-label">چهار رقم آخر شبا<input className={financeInput} inputMode="numeric" value={suffix} onChange={e=>setSuffix(asciiDigits(e.target.value).replace(/\D/g, "").slice(0,4))}/></label><div className="flex gap-2"><Button variant="secondary" onClick={()=>{setNewAccount(false);setError("");}}>بازگشت</Button><Button className="flex-1" onClick={saveAccount}>افزودن حساب</Button></div></>:<>
    <div className="flex justify-between gap-2 text-label"><span className="text-text-secondary">حداکثر قابل برداشت</span><strong>{formatToman(balance)}</strong></div>
    <label className="flex flex-col gap-2 text-label font-medium">مبلغ برداشت (تومان)<input className={financeInput} inputMode="numeric" onKeyDown={event => stepToman(event, value => { setRaw(value); setError(""); })} value={raw&&/^\d+$/.test(raw)?formatAmount(Number(raw)):raw} onChange={e=>{setRaw(amountInput(e.target.value));setError("");}}/></label>
    <div className="flex flex-col gap-2 text-label font-medium">به حساب<Dropdown value={account} options={[...accounts.map(a=>a.label),ADD]} onChange={v=>{setError("");if(v===ADD){setSuffix("");setNewAccount(true);}else setAccount(v);}} placeholder="انتخاب حساب"/></div>
    <p className="text-caption leading-6 text-text-secondary">مبلغ‌های در امانت قابل برداشت نیستند.</p>
    <div className="flex gap-2"><Button variant="secondary" onClick={onClose}>انصراف</Button><Button className="flex-1" onClick={submit}>ثبت درخواست برداشت</Button></div></>}
    {error&&<p role="alert" className="text-caption text-error">{error}</p>}
  </div></Dialog>;
}
