import Breadcrumbs from "@/components/Breadcrumbs";
import ApplyButton from "@/components/careers/ApplyButton";
import { CircuitLines } from "@/components/ui/Stem";
import { HOURS_TEXT, JOB_LOCATION_LINE, type CareerRole } from "@/config/careers";

/** Job title block, laid out like a LinkedIn or Indeed posting header. */
export default function JobHeader({ role, crumbs }: { role: CareerRole; crumbs: { name: string; href: string }[] }) {
  const facts = [`$${role.hourlyRate}/hour CAD`, "Part-time", "Contract", HOURS_TEXT, "Travel required", "Starts immediately"];
  return (
    <section className="relative overflow-hidden bg-[#001532] bg-dotgrid-dark">
      <CircuitLines className="absolute -right-12 -top-6 w-80 opacity-30 hidden md:block" />
      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <Breadcrumbs className="mb-6" items={crumbs} />
        <p className="text-[#F4D734] font-bold text-sm uppercase tracking-widest">CODEship Academy</p>
        <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-white leading-tight tracking-tight mt-3">{role.title}</h1>
        <p className="text-gray-200 text-lg mt-4 max-w-2xl">{JOB_LOCATION_LINE}</p>
        <ul className="flex flex-wrap gap-2 mt-6">
          {facts.map((f) => (
            <li key={f} className="border border-white/25 px-3 py-1.5 text-sm font-semibold text-white">
              {f}
            </li>
          ))}
        </ul>
        <div className="mt-8">
          <ApplyButton role={role.slug} label="Apply now" />
        </div>
      </div>
    </section>
  );
}
