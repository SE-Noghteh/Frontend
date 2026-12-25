import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check } from "lucide-react";
import { fa } from "./model";

export default function VersionTimeline({items}:{items:{id:string; title:string; content:ReactNode}[]}) {
  const rail=useRef<HTMLDivElement>(null);
  const [progress,setProgress]=useState(0);
  const [active,setActive]=useState(0);
  const key=items.map(x=>x.id).join("|");
  useEffect(()=>{
    const el=rail.current;
    if(!el)return;
    let frame=0;
    const update=()=>{
      cancelAnimationFrame(frame);
      frame=requestAnimationFrame(()=>{
        const nodes=Array.from(el.querySelectorAll<HTMLElement>("[data-milestone]"));
        if(!nodes.length)return;
        const center=(node:HTMLElement)=>{const rect=node.querySelector(".ag-node")!.getBoundingClientRect();return rect.top+rect.height/2;};
        const first=center(nodes[0]);
        const last=center(nodes[nodes.length-1]);
        el.style.setProperty("--ag-rail-top", (first-el.getBoundingClientRect().top)+"px");
        el.style.setProperty("--ag-rail-length", Math.max(0,last-first)+"px");
        const cursor=window.innerHeight*.53;
        setProgress(last===first?0:Math.min(1,Math.max(0,(cursor-first)/(last-first))));
        let next=0;nodes.forEach((node,i)=>{if(center(node)<=cursor)next=i;});
        setActive(next);
      });
    };
    const observer=new ResizeObserver(update);observer.observe(el);
    window.addEventListener("scroll",update,{passive:true,capture:true});window.addEventListener("resize",update);update();
    return()=>{cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener("scroll",update,true);window.removeEventListener("resize",update);};
  },[key]);
  return <div ref={rail} className="ag-timeline"><div className="ag-rail"><i style={{transform:`scaleY(${progress})`}}/></div>{items.map((item,i)=><div key={item.id} data-milestone className={`ag-milestone ${active===i?"is-active":""}`}><span className={`ag-node ${i<active?"is-past":""}`}>{i<active?<Check size={17}/>:fa(i+1)}</span><div className="ag-milestone-body">{item.content}</div></div>)}</div>;
}
