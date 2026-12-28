import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { changeSeekerPhone, type Profile } from "@/services/Profile/profileApi";
import { asciiDigits } from "@/utils/mockFinance";

export function SeekerPhoneChange({ token }: { token: string }) {
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [otp, setOtp] = useState("");
  const [notice, setNotice] = useState("");
  const mutation = useMutation({
    mutationFn: ({ number, code }: { number: string; code?: string }) => changeSeekerPhone(token, number, code),
    onSuccess: async (_, { number, code }) => {
      if (!code) {
        setSentTo(number);
        setNotice("کد تأیید ارسال شد.");
        return;
      }
      client.setQueryData<Profile>(
        ["account-profile", "seeker", token], previous => previous && ({ ...previous, data: { ...previous.data, phone: number } }),
      );
      await client.invalidateQueries({ queryKey: ["account-profile", "seeker", token] });
      setOpen(false);
      setNotice("شماره موبایل به‌روزرسانی شد.");
    },
  });
  return <div className="mt-4">
    <Button size="sm" variant="secondary" onClick={() => {
      mutation.reset();
      setPhone("");
      setOtp("");
      setSentTo("");
      setNotice("");
      setOpen(true);
    }}>تغییر شماره موبایل</Button>
    {!open && notice && <p role="status">{notice}</p>}
    {open && <Dialog isOpen title="تغییر شماره موبایل" onClose={() => { setOpen(false); setNotice(""); }} isDismissible={!mutation.isPending}>
      <form className="grid gap-4" onSubmit={event => {
        event.preventDefault();
        if (mutation.isPending) return;
        mutation.mutate(sentTo ? { number: sentTo, code: otp } : { number: phone });
      }}>
        <Input label="شماره موبایل جدید" dir="ltr" type="tel" value={phone} disabled={!!sentTo || mutation.isPending}
          onChange={event => setPhone(asciiDigits(event.target.value).replace(/\D/g, "").slice(0, 11))} />
        {sentTo && <>
          <Input label="کد پیامک" dir="ltr" inputMode="numeric" autoComplete="one-time-code" value={otp} disabled={mutation.isPending}
            onChange={event => setOtp(asciiDigits(event.target.value).replace(/\D/g, "").slice(0, 6))} />
          <div className="flex gap-2">
            <Button size="sm" variant="text" disabled={mutation.isPending} onClick={() => mutation.mutate({ number: sentTo })}>ارسال مجدد کد</Button>
            <Button size="sm" variant="text" disabled={mutation.isPending} onClick={() => { setSentTo(""); setOtp(""); setNotice(""); mutation.reset(); }}>ویرایش شماره</Button>
          </div>
        </>}
        {mutation.isError ? <p role="alert">{mutation.error.message}</p> : notice && <p role="status">{notice}</p>}
        <Button type="submit" loading={mutation.isPending} disabled={sentTo ? !/^\d{6}$/.test(otp) : !/^09\d{9}$/.test(phone)}>
          {sentTo ? "تأیید شماره" : "ارسال کد تأیید"}
        </Button>
      </form>
    </Dialog>}
  </div>;
}
