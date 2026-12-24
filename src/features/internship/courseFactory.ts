import type { EmployerAd } from "@/types/Employer/employer";
import type { AdApplicant } from "@/components/features/EmployerAdDetail/AdApplicants";
import { shiftMonth } from "@/services/Employer/internshipPlan";
import { decodePlan, generalOutput, hasDeliveryPlan } from "@/components/features/Agreement/deliveryPlan";
import { addEnrollment, day, uid, type Course, type Terms } from "./model";
import { readCourses, saveCourses } from "./storage";

export function courseFromAd(ad:EmployerAd, applicants:AdApplicant[]):Course {
  const start=ad.deliveryDate||day(),end=shiftMonth(start,Number(ad.internshipDuration)||1),raw=ad.deliverables??"",versioned=hasDeliveryPlan(raw);
  const template:Terms={title:ad.title,description:generalOutput(raw)||ad.description||"اهداف دوره",start,end,hours:Number(ad.weeklyHours)||12,payment:!ad.hasAllowance?"unpaid":versioned&&decodePlan(raw).some(s=>s.percent>0)?"stages":"end",amount:ad.hasAllowance?(ad.budget??0):0,versioned,stages:versioned?decodePlan(raw).map(s=>({...s,id:uid()})):[]};
  return {id:"ad-"+ad.id,title:ad.title,description:ad.description||template.description,category:ad.category||"کارآموزی",capacity:Math.max(3,applicants.length),template,materials:[],notices:[],applicants:applicants.filter(a=>["new","reviewing","accepted"].includes(a.status)).map(a=>({id:a.id,name:a.name,minor:a.age===undefined||a.age<18})),enrollments:[],demo:ad.source!=="backend"};
}
export function acceptInternshipApplicant(ad:EmployerAd, applicants:AdApplicant[], applicantId:string) {
  const selected=applicants.find(a=>a.id===applicantId);
  if(ad.kind!=="internship"||!selected||!["new","reviewing"].includes(selected.status)||selected.contractId)throw new Error("این درخواست قابل انتخاب نیست.");
  const courses=readCourses("employer");
  let course=courses.find(c=>c.id==="ad-"+ad.id);
  if(!course){course=courseFromAd(ad,applicants);courses.push(course);}
  const candidate={id:selected.id,name:selected.name,minor:selected.age===undefined||selected.age<18};
  if(!course.applicants.some(a=>a.id===candidate.id))course.applicants.push(candidate);
  course.template=courseFromAd(ad,applicants).template;
  course.capacity=Math.max(course.capacity,applicants.length,course.enrollments.filter(e=>e.phase!=="cancelled").length+1);
  const e=addEnrollment(course,applicantId);
  if(!e)throw new Error("ظرفیت دوره تکمیل شده یا درخواست قبلاً انتخاب شده است.");
  saveCourses("employer",courses);
  return {courseId:course.id,enrollmentId:e.id};
}
