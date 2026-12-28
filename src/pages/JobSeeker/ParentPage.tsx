
import { PageHeader } from "@/components/shared/PageHeader/PageHeader";
import { ParentContent } from "@/components/features/SeekerParent/ParentContent";

export default function ParentPage() {
  return (
    <div className="flex flex-col gap-4 lg:gap-5">
      <PageHeader
        breadcrumb={[
          { label: "والد" },
          { label: "وضعیت والد" },
        ]}
        title="والد"
      />

      <ParentContent />
    </div>
  );
}
