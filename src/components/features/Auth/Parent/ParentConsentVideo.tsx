import { IdentityVideoCapture } from "../Shared/IdentityVideoCapture";

export function ParentConsentVideo(props: {file: File | null;onChange:(file:File|null)=>void;error?:string;required?:boolean}) {
  return <IdentityVideoCapture {...props}/>;
}
