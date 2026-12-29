import { IdentityVideoCapture } from "../Shared/IdentityVideoCapture";

interface VideoUploadBoxProps {
  value?: File | string | null;
  onChange?: (file: File | null) => void;
  error?: string;
}
export function VideoUploadBox({value,onChange,error}: VideoUploadBoxProps) {
  return <IdentityVideoCapture file={value ?? null} onChange={file=>onChange?.(file)} error={error} showLabel={false} minSeconds={5} allowWebmUpload={false} filePrefix="seeker-identity"/>;
}
