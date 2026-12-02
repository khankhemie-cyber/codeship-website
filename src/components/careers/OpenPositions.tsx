import Link from "next/link";
import { JOB_LOCATION_LINE, ROLES } from "@/config/careers";

function Arrow() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-0.5">
      <path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Job-board style list of open roles, each linking to its full description. */
export default function OpenPositions() {
  return (
    <ul className="border-t border-[#001532]/15">
      {ROLES.map((role) => (
        <li key={role.slug} id={role.slug} className="border-b border-[#001532]/15 scroll-mt-28">
          <Link
            href={`/careers/${role.slug}`}
            className="group grid grid-cols-1 md:grid-cols-[1fr_auto] gap-x-10 gap-y-3 py-7 sm:py-8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6F7C]"
          >
            <div>
              <h3 className="font-display text-2xl font-extrabold text-[#001532] group-hover:text-[#0F6F7C] transition-colors">
                {role.title}
              </h3>
              <p className="text-base text-gray-600 mt-2">{JOB_LOCATION_LINE}</p>
              <p className="text-base text-gray-700 mt-3">{role.summary}</p>
            </div>
            <div className="md:text-right flex md:flex-col md:items-end justify-between md:justify-start gap-3">
              <p className="text-base">
                <span className="font-bold text-[#001532]">${role.hourlyRate}/hour</span>
                <span className="text-gray-600"> · Part-time contract</span>
              </p>
              <span className="inline-flex items-center gap-2 text-base font-bold text-[#0F6F7C]">
                View role and apply <Arrow />
              </span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
