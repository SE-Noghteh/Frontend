import { useId, useState } from "react";
import { MessageCircle, PanelLeftClose, PanelLeftOpen, Send } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import "./agreementStudio.css";

/** UI only; no message history request or websocket. */
export function WorkspaceChat({onOpenChange}: {onOpenChange?: (open:boolean)=>void} = {}) {
  const [open,setOpen]=useState(true);
  const reduce=useReducedMotion();
  const id=useId();
  return <div className="ag-side-chat">
    <button type="button" className="ag-chat-toggle" aria-expanded={open} aria-controls={id} onClick={()=>{setOpen(!open);onOpenChange?.(!open);}}>
      <MessageCircle size={18}/><span>{open?"بستن گفت‌وگو":"گفت‌وگو با طرف مقابل"}</span>{open?<PanelLeftClose size={18}/>:<PanelLeftOpen size={18}/>}
    </button>
    <AnimatePresence initial={false}>{open&&<motion.div id={id} className="ag-inline-chat" initial={reduce?false:{height:0,opacity:0}} animate={{height:"auto",opacity:1}} exit={reduce?undefined:{height:0,opacity:0}} transition={{duration:reduce?0:.22}}>
      <div className="ag-chat-thread"><p>هنوز پیامی در این گفت‌وگو وجود ندارد.</p></div>
      <div className="ag-chat-compose"><textarea disabled rows={2} placeholder="پیام شما..." aria-label="پیام شما"/><button type="button" className="ag-btn" disabled aria-label="ارسال پیام"><Send size={16}/></button></div>
    </motion.div>}</AnimatePresence>
  </div>;
}
