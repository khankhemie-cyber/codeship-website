import type { Metadata } from "next";
import OpenPositions from "@/components/careers/OpenPositions";
import { PageHero, Section, SectionHeader } from "@/components/ui/Page";
import { ABOUT_COMPANY, CAREER_AREAS_TEXT } from "@/config/careers";
import { pageMetadata } from "@/lib/pageMetadata";
import { breadcrumbSchema } from "@/lib/schema";

export const metadata: Metadata = pageMetadata({
  title: "Careers: Coding and Robotics Instructors | CODEship Academy",
  description:
    "CODEship Academy is hiring a Senior Instructor ($35/hr) and an Assistant Instructor ($20/hr). Part-time contract roles, 4 to 10 hours a week, teaching coding and robotics to students aged 4 to 16, online and in Durham Region, Markham, Stouffville, Scarborough and Vaughan.",
  path: "/careers",
});

const crumbs = [
  { name: "Home", href: "/" },
  { name: "Careers", href: "/careers" },
];

export default function CareersPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema(crumbs)) }} />

      <PageHero
        crumbs={crumbs}
        eyebrow="Careers"
        title="Careers at CODEship Academy"
        lead={`Teach coding and robotics to students aged 4 to 16, online and at partner sites in ${CAREER_AREAS_TEXT}.`}
      />

      <Section tone="white">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 lg:gap-16">
          <div className="lg:col-span-1">
            <h2 className="font-display text-3xl font-extrabold text-[#001532] tracking-tight">About CODEship Academy</h2>
          </div>
          <div className="lg:col-span-2 max-w-3xl">
            {ABOUT_COMPANY.map((p) => (
              <p key={p} className="text-lg text-gray-700 leading-relaxed mb-4 last:mb-0">
                {p}
              </p>
            ))}
          </div>
        </div>
      </Section>

      <Section id="roles">
        <SectionHeader title="Open positions" lead="Two part-time contract roles, 4 to 10 hours a week, starting immediately. Both involve travel between partner sites." />
        <OpenPositions />
      </Section>
    </>
  );
}
