import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHero, Section } from "@/components/ui/Page";
import { pageMetadata } from "@/lib/pageMetadata";
import {
  ClinicInquiryForm,
  FamilyInquiryForm,
  FranchiseInquiryForm,
  GeneralContactForm,
  PartnerInquiryForm,
  SchoolInquiryForm,
} from "@/components/forms";

/**
 * Staff and test page showing all six CODEship forms in one place. It exists
 * only when NEXT_PUBLIC_FORMS_PREVIEW is "true" at build time; otherwise 404.
 * The partner form has no public page yet, so this is where it is tested.
 */
const ENABLED = process.env.NEXT_PUBLIC_FORMS_PREVIEW === "true";

export const metadata: Metadata = pageMetadata({
  title: "Forms preview | CODEship Academy",
  description: "Internal preview of CODEship Academy website forms.",
  path: "/forms-preview",
  noindex: true,
});

const FORMS = [
  { id: "family", title: "Family inquiry", Form: FamilyInquiryForm },
  { id: "school", title: "School", Form: SchoolInquiryForm },
  { id: "clinic", title: "Clinic", Form: ClinicInquiryForm },
  { id: "partner", title: "Partner or sponsor", Form: PartnerInquiryForm },
  { id: "franchise", title: "Franchise", Form: FranchiseInquiryForm },
  { id: "contact", title: "General contact", Form: GeneralContactForm },
];

export default function FormsPreviewPage() {
  if (!ENABLED) notFound();
  return (
    <>
      <PageHero eyebrow="Internal" title="Forms preview" lead="Every CODEship form, for testing." />
      {FORMS.map(({ id, title, Form }) => (
        <Section key={id} narrow id={id}>
          <h2 className="text-2xl font-extrabold text-[#001532] mb-6">{title}</h2>
          <div className="relative bg-white shadow-sm p-6 sm:p-8">
            <Form />
          </div>
        </Section>
      ))}
    </>
  );
}
