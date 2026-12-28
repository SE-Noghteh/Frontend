import type { MediaRef } from "./model";
const DB="noghteh-internship-media-v1", STORE="files";
function openDB():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>{r.result.createObjectStore(STORE);};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error??new Error("ذخیره‌سازی محلی در دسترس نیست."));});}
async function run<T>(mode:IDBTransactionMode,request:(store:IDBObjectStore)=>IDBRequest<T>):Promise<T>{
 const db=await openDB();try{return await new Promise<T>((resolve,reject)=>{const tx=db.transaction(STORE,mode);const r=request(tx.objectStore(STORE));tx.oncomplete=()=>resolve(r.result);tx.onerror=()=>reject(tx.error??new Error("ذخیره فایل ناموفق بود."));tx.onabort=()=>reject(tx.error??new Error("ذخیره فایل لغو شد."));});}finally{db.close();}
}
const key=(scope:string,id:string)=>scope+"|"+id;
export function validateMedia(file:Pick<File,"name"|"type"|"size">,kind:"video"|"pdf"|"file"|"subtitles"):string {
 if(!file.size)return "فایل خالی است.";
 const max=kind==="video"?100*1024*1024:kind==="subtitles"?2*1024*1024:25*1024*1024;
 if(file.size>max)return "حداکثر حجم مجاز "+(max/1024/1024).toLocaleString("fa-IR")+" مگابایت است.";
 if(kind==="video"&&!["video/mp4","video/webm","video/ogg"].includes(file.type)&&!(file.type===""&&/\.(mp4|webm|ogv)$/i.test(file.name)))return "ویدیو باید MP4، WebM یا Ogg باشد.";
 if(kind==="pdf"&&file.type!=="application/pdf"&&!(file.type===""&&/\.pdf$/i.test(file.name)))return "فایل PDF انتخاب کنید.";
 if(kind==="subtitles"&&!/\.vtt$/i.test(file.name))return "فایل زیرنویس باید VTT باشد.";
 return "";
}
export async function putMedia(scope:string,file:File,kind:"video"|"pdf"|"file"|"subtitles"):Promise<MediaRef>{
 const issue=validateMedia(file,kind);if(issue)throw new Error(issue);if(!scope)throw new Error("نشست معتبر نیست.");
 const id=crypto.randomUUID(),type=kind==="subtitles"?"text/vtt":kind==="pdf"?"application/pdf":file.type||(/\.webm$/i.test(file.name)?"video/webm":/\.ogv$/i.test(file.name)?"video/ogg":kind==="video"?"video/mp4":"application/octet-stream");
 const blob=new Blob([file],{type});await run("readwrite",s=>s.put(blob,key(scope,id)));return {id,name:file.name,type,size:file.size};
}
export async function getMedia(scope:string,id:string):Promise<Blob|undefined>{if(!scope)return undefined;return run("readonly",s=>s.get(key(scope,id)));}
export async function removeMedia(scope:string,id:string){if(scope)await run("readwrite",s=>s.delete(key(scope,id)));}
export async function clearMediaScope(scope:string){
 if(!scope)return;const db=await openDB();
 try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction(STORE,"readwrite"),s=tx.objectStore(STORE),r=s.openCursor(IDBKeyRange.bound(scope+"|",scope+"|\uffff"));r.onsuccess=()=>{const cursor=r.result;if(cursor){cursor.delete();cursor.continue();}};tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}finally{db.close();}
}
