import { useEffect, useState } from "react";

/** Refresh local collaboration screens and cards when stored collaboration data changes. */
export function useLocalWorkflowRevision() {
  const [revision,setRevision] = useState(0);
  useEffect(()=>{
    const refresh=()=>setRevision(value=>value+1);
    window.addEventListener("storage",refresh);
    window.addEventListener("local-collaboration-changed",refresh);
    window.addEventListener("focus",refresh);
    return ()=>{window.removeEventListener("storage",refresh);window.removeEventListener("local-collaboration-changed",refresh);window.removeEventListener("focus",refresh);};
  },[]);
  return revision;
}
