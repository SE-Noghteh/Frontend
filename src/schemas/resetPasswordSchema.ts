
import * as yup from "yup";
import { passwordSchema } from "@/schemas/passwordSchema";

export const resetPasswordSchema = yup.object({
  password: passwordSchema,

  confirmPassword: yup
    .string()
    .required("تکرار رمز عبور الزامی است.")
    .oneOf([yup.ref("password")], "رمز عبور و تکرار آن یکسان نیستند."),
});

export type ResetPasswordFormValues = yup.InferType<
  typeof resetPasswordSchema
>;
