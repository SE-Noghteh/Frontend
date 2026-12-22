import { seekerDropdownColors } from "@/data/seekerDropdownColors";
import { AuthHeading } from "../../Shared/AuthHeading";
import { useForm, Controller, FormProvider } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { Input } from "../../Shared/AuthInputs";
import { Dropdown } from "@/components/ui/Dropdown";
import { Button } from "@/components/ui/Button";
import { RadioGroup } from "@/components/ui/RadioGroup";
import { FileUploadBox } from "../FileUploadBox";
import { SkillsSelector } from "../SkillsSelector";
import { IdentityInstructionsBox } from "../IdentityInstructionsBox";
import { VideoUploadBox } from "../VideoUploadBox";
import { registerBasicSchema, type RegisterBasicFormValues } from "@/schemas/registerJobSeekerSchema";
import { monthOptions } from "@/data/registerData";
import { useEffect, useRef } from "react";
import { useSignupOptions, useProvinces, useCities } from "@/hooks/JobSeeker/useJobSeekerSignup";
import { FormBirthDateInput } from "@/components/features/Auth/JobSeeker/FormBirthDateInput";
import { DateObject } from "react-multi-date-picker";

interface FieldIssue {
  field: string;
  message: string;
}

interface BasicInfoStepProps {
  onNext: (data: RegisterBasicFormValues) => void;
  defaultValues?: Partial<RegisterBasicFormValues>;
  fieldIssues?: FieldIssue[];
}

export function BasicInfoStep({ onNext, defaultValues, fieldIssues }: BasicInfoStepProps) {
  const { data: options, isLoading: isLoadingOptions } = useSignupOptions();
  const { data: provinceList, isLoading: isLoadingProvinces } = useProvinces();

  const methods = useForm<RegisterBasicFormValues>({
    resolver: yupResolver(registerBasicSchema),
    mode: "onTouched",
    defaultValues: {
      gender: "",
      province: "",
      city: "",
      birthDateObj: null as any,
      interests: [],
      ...defaultValues,
    }
  });

  const { register, handleSubmit, control, setValue, watch, formState: { errors } } = methods;

  const currentValues = watch();

  const adminErrors: Record<string, string> = {};
  (fieldIssues || []).forEach((issue) => {
    if (issue?.field && issue?.message) adminErrors[issue.field] = issue.message;
  });

  const getAdminError = (field: string, currentValue: any, initialValue: any) => {
    if (!adminErrors[field]) return undefined;
    
    let isChanged = false;
    if (Array.isArray(currentValue) && Array.isArray(initialValue)) {
      isChanged = JSON.stringify(currentValue) !== JSON.stringify(initialValue);
    } else if (currentValue instanceof File) {
      isChanged = true; 
    } else {
      isChanged = currentValue !== initialValue;
    }

    if (isChanged) return undefined;
    return adminErrors[field];
  };

  const mergeError = (field: string, localError: string | undefined, currentValue: any, initialValue: any) =>
    localError || getAdminError(field, currentValue, initialValue);

  const idCardImage = watch("idCardImage");
  const identityVideo = watch("identityVideo");
  const selectedProvince = watch("province");

  const { data: citiesList, isLoading: isLoadingCities } = useCities(selectedProvince);

  const firstName = watch("firstName");
  const lastName = watch("lastName");

  const birthDateObj = watch("birthDateObj") as DateObject | null;
  const birthYear = birthDateObj?.year?.toString() || "";
  const birthMonth = birthDateObj?.month?.number?.toString() || "";
  const birthDay = birthDateObj?.day?.toString() || "";

  const fullName = `${firstName || ""} ${lastName || ""}`.trim();
  const monthName = monthOptions.find(m =>
    m.value === birthMonth ||
    m.value === String(Number(birthMonth)) ||
    m.value === birthMonth?.padStart(2, '0')
  )?.label;

  const birthDate = birthDay && monthName && birthYear ? `${birthDay} ${monthName} ${birthYear}` : "";
  
  const rawCityList = Array.isArray(citiesList)
    ? citiesList
    : (citiesList as any)?.data || (citiesList as any)?.cities || [];

  const cityOptions = rawCityList.map((city: any) =>
    typeof city === "string" ? { label: city, value: city } : { label: city.name ?? city.title ?? String(city), value: city.name ?? city.title ?? String(city) }
  );
  const genderOptions = options?.genders.map(gender => ({
    label: gender === "male" ? "مرد" : "زن",
    value: gender
  })) || [];

  const rawProvinceList = Array.isArray(provinceList)
    ? provinceList
    : (provinceList as any)?.data || (provinceList as any)?.provinces || [];

  const provinceOptions = rawProvinceList.map((p: any) =>
    typeof p === "string"
      ? { label: p, value: p }
      : { label: p.name ?? p.title ?? String(p), value: p.name ?? p.title ?? String(p) }
  );

  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    setValue("city", "");
  }, [selectedProvince, setValue]);

  const initialFilesLoaded = useRef(false);
  useEffect(() => {
    if (!initialFilesLoaded.current) {
      if (defaultValues?.idCardImage) {
        setValue("idCardImage", defaultValues.idCardImage);
      }
      if (defaultValues?.identityVideo) {
        setValue("identityVideo", defaultValues.identityVideo);
      }
      initialFilesLoaded.current = true;
    }
  }, [defaultValues, setValue]);

  if (isLoadingOptions || isLoadingProvinces) {
    return <div className="text-center p-4">در حال دریافت اطلاعات...</div>;
  }

  return (
    <FormProvider {...methods}>
      <form onSubmit={handleSubmit(onNext)} className="flex flex-col gap-4">
        <div className="text-right mb-2">
          <AuthHeading>اطلاعات پایه</AuthHeading>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="نام"
            isRequired
            {...register("firstName")}
            error={mergeError("first_name", errors.firstName?.message, currentValues.firstName, defaultValues?.firstName)}
          />
          <Input
            label="نام خانوادگی"
            isRequired
            {...register("lastName")}
            error={mergeError("last_name", errors.lastName?.message, currentValues.lastName, defaultValues?.lastName)}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="seeker-province" className="text-label font-bold text-text-primary">استان</label>
            <Controller control={control} name="province" render={({field}) => <Dropdown colors={seekerDropdownColors} id="seeker-province" value={field.value ?? ""} options={provinceOptions.map((option: {value:string}) => option.value)} onChange={value => { field.onChange(value); field.onBlur(); }} error={Boolean(mergeError("province", errors.province?.message, currentValues.province, defaultValues?.province))} />}/>
            {mergeError("province", errors.province?.message, currentValues.province, defaultValues?.province) && <p className="text-caption text-error">{mergeError("province", errors.province?.message, currentValues.province, defaultValues?.province)}</p>}
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="seeker-city" className="text-label font-bold text-text-primary">شهر</label>
            <Controller control={control} name="city" render={({field}) => <Dropdown colors={seekerDropdownColors} id="seeker-city" value={field.value ?? ""} options={cityOptions.map((option: {value:string}) => option.value)} disabled={!selectedProvince || isLoadingCities} onChange={value => { field.onChange(value); field.onBlur(); }} error={Boolean(mergeError("city", errors.city?.message, currentValues.city, defaultValues?.city))} />}/>
            {mergeError("city", errors.city?.message, currentValues.city, defaultValues?.city) && <p className="text-caption text-error">{mergeError("city", errors.city?.message, currentValues.city, defaultValues?.city)}</p>}
          </div>
        </div>

        <Input 
          label="نشانی کامل محل سکونت" 
          isRequired 
          {...register("address")} 
          error={mergeError("address", errors.address?.message, currentValues.address, defaultValues?.address)}  
        />
        
        <Input 
          label="کد پستی" 
          isRequired 
          placeholder="**********" 
          {...register("postalCode")} 
          error={mergeError("postal_code", errors.postalCode?.message, currentValues.postalCode, defaultValues?.postalCode)}  
        />
        
        <Input 
          label="کد ملی" 
          isRequired 
          placeholder="**********" 
          {...register("nationalCode")} 
          error={mergeError("national_code", errors.nationalCode?.message, currentValues.nationalCode, defaultValues?.nationalCode)}  
        />

        <div className="auth-birth-gender grid grid-cols-1 gap-4 md:grid-cols-2 items-start">
          <FormBirthDateInput 
            adminError={getAdminError("birth_date", currentValues.birthDateObj, defaultValues?.birthDateObj)} 
            initialBirthDate={defaultValues?.birthDateObj as any}
          />

          <Controller
            name="gender"
            control={control}
            render={({ field }) => (
              <RadioGroup 
                label="جنسیت" 
                isRequired 
                options={genderOptions} 
                value={field.value} 
                onChange={field.onChange} 
                error={mergeError("gender", errors.gender?.message, currentValues.gender, defaultValues?.gender)} 
              />
            )}
          />

        </div>

        <div className="flex flex-col gap-1.5 mt-2">
          <label className="text-label text-text-primary font-medium">تصویر صفحه اول شناسنامه کارجو <span className="text-status-error">*</span></label>
          <FileUploadBox
            title="تصویر صفحه اول شناسنامه کارجو"
            description="تصویر را اینجا بکش یا انتخاب کن"
            subDescription="تصویر خوانا، بدون برش و بدون انعکاس نور"
            buttonText="انتخاب تصویر"
            accept="image/*"
            value={idCardImage as any}
            onChange={(file) => setValue("idCardImage", file as any, { shouldValidate: true })}
            error={mergeError("identity_document", errors.idCardImage?.message, currentValues.idCardImage, defaultValues?.idCardImage)}
          />
          <p className="text-caption text-text-secondary text-right leading-relaxed mt-1">
            فرمت مجاز: تصویر JPG یا PNG - حداکثر ۵ مگابایت.
          </p>
        </div>

        <div className="flex flex-col gap-3 mt-2">
          <label className="text-label text-text-primary font-medium">ویدیو تایید هویت کارجو <span className="text-status-error">*</span></label>
          <IdentityInstructionsBox fullName={fullName} birthDate={birthDate} />
          <VideoUploadBox 
            value={identityVideo as any} 
            onChange={(file) => setValue("identityVideo", file as any, { shouldValidate: true })} 
            error={mergeError("verification_video", errors.identityVideo?.message, currentValues.identityVideo, defaultValues?.identityVideo)} 
          />
        </div>

        <Controller
          name="interests"
          control={control}
          render={({ field }) => (
            <SkillsSelector
              value={field.value || []}
              onChange={field.onChange}
              error={mergeError("interests", errors.interests?.message, currentValues.interests, defaultValues?.interests)}
              options={options?.interests}
            />
          )}
        />

        <div className="flex items-center gap-4 mt-4">
          <Button type="submit" variant="primary" fullWidth>
            ادامه، اطلاعات حساب
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}