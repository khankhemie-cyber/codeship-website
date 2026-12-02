import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ApplicationForm from "@/components/careers/ApplicationForm";
import JobDescription from "@/components/careers/JobDescription";
import JobHeader from "@/components/careers/JobHeader";
import { Section, SectionHeader } from "@/components/ui/Page";
import { CAREER_AREAS_TEXT, ROLES } from "@/config/careers";
import { pageMetadata } from "@/lib/pageMetadata";
import { breadcrumbSchema, jobPostingSchema } from "@/lib/schema";

// Each role has its own page so its JobPosting sits on a single-job page, as
// Google for Jobs asks (it ignores JobPosting markup on job-list pages).
// /careers lists both roles.
export const dynamicParams = false;

export function generateStaticParams() {
  return ROLES.map((r) => ({ role: r.slug }));
}

function findRole(slug: string) {
  return ROLES.find((r) => r.slug === slug);
}

export function generateMetadata({ params }: { params: { role: string } }): Metadata {
  const role = findRole(params.role);
  if (!role) return {};
  return pageMetadata({
    title: `${role.title}, $${role.hourlyRate}/hr Part-time | CODEship Academy`,
    description: `${role.title} at CODEship Academy: $${role.hourlyRate}/hr CAD, part-time contract, 4 to 10 hours a week, starting immediately. ${role.summary} Online and at partner sites in ${CAREER_AREAS_TEXT}.`,
    path: `/careers/${role.slug}`,
  });
}

export default function RolePage({ params }: { params: { role: string } }) {
  const role = findRole(params.role);
  if (!role) notFound();

  const crumbs = [
    { name: "Home", href: "/" },
    { name: "Careers", href: "/careers" },
    { name: role.title, href: `/careers/${role.slug}` },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jobPostingSchema(role)) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema(crumbs)) }} />

      <JobHeader role={role} crumbs={crumbs} />

      <Section tone="white">
        <JobDescription role={role} />
      </Section>

      <Section narrow id="apply">
        <SectionHeader center title={`Apply for ${role.title}`} />
        <ApplicationForm defaultRole={role.slug} />
      </Section>
    </>
  );
}
