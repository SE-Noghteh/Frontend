import * as yup from "yup";
import { passwordRules } from "@/utils/passwordValidation";

export const passwordSchema = passwordRules.reduce(
  (schema, rule) => schema.test(
    rule.key,
    rule.error,
    (value) => !value || rule.check(value),
  ),
  yup.string().required("رمز عبور را وارد کنید"),
);
