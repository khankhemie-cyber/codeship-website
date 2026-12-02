import {
  ABOUT_COMPANY,
  HIRING_PROCESS_TEXT,
  LOCATION_TEXT,
  POSTING_DISCLOSURES,
  roleOffer,
  type CareerRole,
} from "@/config/careers";

function Heading({ children }: { children: React.ReactNode }) {
  return <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#001532] tracking-tight mt-12 mb-4 first:mt-0">{children}</h2>;
}

function Paragraphs({ items }: { items: string[] }) {
  return (
    <>
      {items.map((p) => (
        <p key={p} className="text-lg text-gray-700 leading-relaxed mb-4 last:mb-0">
          {p}
        </p>
      ))}
    </>
  );
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2.5">
      {items.map((item) => (
        <li key={item} className="relative pl-6 text-lg text-gray-700 leading-relaxed">
          <span aria-hidden="true" className="absolute left-0 top-[0.7em] h-1.5 w-1.5 bg-[#0F6F7C]" />
          {item}
        </li>
      ))}
    </ul>
  );
}

/** A conventional job description: company, role, responsibilities, qualifications, offer, location, process. */
export default function JobDescription({ role }: { role: CareerRole }) {
  return (
    <article className="max-w-3xl">
      <Heading>About CODEship Academy</Heading>
      <Paragraphs items={ABOUT_COMPANY} />

      <Heading>About the role</Heading>
      <Paragraphs items={role.aboutRole} />

      <Heading>Key responsibilities</Heading>
      <Bullets items={role.responsibilities} />

      <Heading>Qualifications</Heading>
      <Bullets items={role.qualifications} />

      <Heading>Preferred qualifications</Heading>
      <Bullets items={role.preferred} />

      <Heading>What we offer</Heading>
      <Bullets items={roleOffer(role)} />

      <Heading>Location</Heading>
      <Paragraphs items={[LOCATION_TEXT]} />

      <Heading>Hiring process</Heading>
      <Paragraphs items={[HIRING_PROCESS_TEXT]} />

      <div className="mt-12 pt-8 border-t border-[#001532]/10 space-y-3">
        {POSTING_DISCLOSURES.map((line) => (
          <p key={line} className="text-base text-gray-600 leading-relaxed">
            {line}
          </p>
        ))}
      </div>
    </article>
  );
}
