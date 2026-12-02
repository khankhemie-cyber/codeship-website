/**
 * Careers content (/careers and /careers/[role]): the open roles, written as
 * conventional job descriptions, plus the application form endpoint and the
 * JobPosting dates. Every fact here has been confirmed by CODEship: do not add
 * benefits, requirements or details that have not been.
 */

/**
 * Formspree form ID for instructor applications (the part after
 * https://formspree.io/f/). Submissions are delivered to whichever email the
 * form is set up with in Formspree; it should be admin@codeshipacademy.com.
 * While this is empty the page shows an email-to-apply note instead of the form.
 */
export const CAREERS_FORMSPREE_ID = "";

export const CAREERS_EMAIL = "admin@codeshipacademy.com";

/**
 * JobPosting dates. Fixed (not the build date) so the posting does not look
 * newly posted on every deploy. When the roles are re-posted, move both dates:
 * validThrough is 90 days after datePosted.
 */
export const JOB_DATE_POSTED = "2026-11-21";
export const JOB_VALID_THROUGH = "2027-02-19";

/** Areas with partner sites, in the order they are listed to candidates. */
export const CAREER_AREAS = ["Durham Region", "Markham", "Stouffville", "Scarborough", "Vaughan"] as const;

/** "Durham Region, Markham, Stouffville, Scarborough and Vaughan" */
export const CAREER_AREAS_TEXT = `${CAREER_AREAS.slice(0, -1).join(", ")} and ${CAREER_AREAS[CAREER_AREAS.length - 1]}`;

/** Where Durham-based hires may also have shifts. */
export const CAREERS_HOME_LOCATION = "21 Simcoe St South, Oshawa";

export const ROBOTICS_KITS = "Makeblock mBot2, LEGO SPIKE, Edison V3 and micro:bit";

/** Shown under the job title, LinkedIn-style. */
export const JOB_LOCATION_LINE = `${CAREER_AREAS_TEXT}, ON (hybrid: online and on-site)`;

export const ABOUT_COMPANY = [
  "CODEship Academy teaches coding, AI and STEM to students aged 4 to 16. Classes run in person at partner sites across Durham Region, Markham, Stouffville, Scarborough and Vaughan, at our home at Core21 in Oshawa, and live online across Canada.",
  `Students learn through hands-on projects, using CODEship's own coding software and curriculum alongside ${ROBOTICS_KITS} robotics kits. Our mission is simple: every child has an idea worth building, and we give them the skills and the confidence to build it.`,
];

export const LOCATION_TEXT = `This role is hybrid. Classes are taught online or in person at partner sites in ${CAREER_AREAS_TEXT}, and a travel allowance is included when you travel to a partner site. Candidates based in Durham Region may also have shifts at our location at ${CAREERS_HOME_LOCATION}.`;

export const HIRING_PROCESS_TEXT =
  "Our hiring process has four stages: an initial screening, two interviews and an offer. Successful candidates provide a current Vulnerable Sector Check before their start date.";

export const WORK_AUTHORIZATION = "Legally eligible to work in Canada without sponsorship";

export type RoleSlug = "senior-instructor" | "assistant-instructor";

export interface CareerRole {
  slug: RoleSlug;
  title: string;
  /** CAD per hour. */
  hourlyRate: number;
  /** One sentence for the open-positions list and meta description. */
  summary: string;
  /** "About the role" paragraphs. */
  aboutRole: string[];
  responsibilities: string[];
  qualifications: string[];
  preferred: string[];
}

/** "What we offer" for a role, pay first. */
export function roleOffer(role: CareerRole): string[] {
  return [
    `$${role.hourlyRate} per hour (CAD)`,
    "Flexible scheduling: approximately 2 to 4 hours a week to start, with the opportunity to take on more classes and shifts",
    "Travel allowance when travelling to partner sites",
    "The opportunity to grow your teaching career",
  ];
}

export const ROLES: CareerRole[] = [
  {
    slug: "senior-instructor",
    title: "Senior Instructor",
    hourlyRate: 35,
    summary: "Lead coding and robotics classes for students aged 4 to 16.",
    aboutRole: [
      "We are hiring a Senior Instructor to lead coding and robotics classes for students aged 4 to 16. You will run classes of up to 20 students, online or at our partner sites, teaching with CODEship's own curriculum and software and our robotics kits.",
      "This is a contract position (not permanent) starting immediately, at approximately 2 to 4 hours a week, with the opportunity to take on more classes and shifts.",
    ],
    responsibilities: [
      "Lead and manage classes of up to 20 students, online and in person",
      "Prepare lessons using CODEship's curriculum and coding software",
      `Set up the classroom and robotics kits (${ROBOTICS_KITS}) before each class`,
      "Mark student projects and prepare report and progress cards",
      "Provide updates to parents",
    ],
    qualifications: [
      "A background in coding, programming and robotics",
      "Able to teach in English",
      WORK_AUTHORIZATION,
      "A current Vulnerable Sector Check, provided before your start date",
    ],
    preferred: ["Experience working with children", "Teaching experience"],
  },
  {
    slug: "assistant-instructor",
    title: "Assistant Instructor",
    hourlyRate: 20,
    summary: "Support the lead instructor in coding and robotics classes for students aged 4 to 16.",
    aboutRole: [
      "We are hiring an Assistant Instructor to support our lead instructors in coding and robotics classes for students aged 4 to 16. You will work alongside the lead instructor in classes of up to 20 students, online or at our partner sites.",
      "The role is open to candidates who are earlier in their career: less experience is required. It is a contract position (not permanent) starting immediately, at approximately 2 to 4 hours a week, with the opportunity to take on more classes and shifts.",
    ],
    responsibilities: [
      "Support the lead instructor in classes of up to 20 students, online and in person",
      "Help prepare lessons using CODEship's curriculum and coding software",
      `Help set up the classroom and robotics kits (${ROBOTICS_KITS})`,
      "Help mark student projects and prepare report and progress cards",
      "Help with updates to parents",
    ],
    qualifications: [
      "An interest or background in coding, programming or robotics",
      "Able to teach in English",
      WORK_AUTHORIZATION,
      "A current Vulnerable Sector Check, provided before your start date",
    ],
    preferred: ["Experience working with children", "Teaching experience"],
  },
];
