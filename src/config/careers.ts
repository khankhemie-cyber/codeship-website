/**
 * Careers content (/careers and /careers/[role]): the open roles, written as
 * conventional job descriptions, plus the application form endpoint and the
 * JobPosting dates. Every fact here has been confirmed by CODEship: do not add
 * benefits, requirements or details that have not been.
 */

/**
 * HubSpot form GUID for instructor applications (Marketing > Forms > the form >
 * the ID in its URL or embed code). The careers form posts to HubSpot's
 * submission API with contact properties named careers_* plus firstname,
 * lastname, email and phone; the HubSpot form must include each of them.
 * HubSpot emails each submission to the recipients set on the form
 * (admin@codeshipacademy.com). While this is empty the page shows an
 * email-to-apply note instead of the form.
 */
export const CAREERS_HUBSPOT_FORM_ID = "";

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
export const CAREERS_HOME_POSTAL_CODE = "L1H 4G1";

export const HOURS_TEXT = "4 to 10 hours a week";

export const ROBOTICS_KITS = "Makeblock mBot2, LEGO SPIKE, Edison V3 and micro:bit";

/** Shown under the job title, LinkedIn-style. */
export const JOB_LOCATION_LINE = `${CAREER_AREAS_TEXT}, ON (on-site at partner sites, plus online)`;

export const ABOUT_COMPANY = [
  "CODEship Academy teaches coding, AI and STEM to students aged 4 to 16. Classes run in person at partner sites across Durham Region, Markham, Stouffville, Scarborough and Vaughan, at our home at Core21 in Oshawa, and live online across Canada.",
  `Students learn through hands-on projects, using CODEship's own coding software and curriculum alongside ${ROBOTICS_KITS} robotics kits. Our mission is simple: every child has an idea worth building, and we give them the skills and the confidence to build it.`,
];

export const LOCATION_TEXT = `This role involves travel. Classes are taught in person at partner sites in ${CAREER_AREAS_TEXT}, as well as online, and you should be able to travel between partner sites. A travel allowance is included when you travel to a partner site. Candidates based in Durham Region may also have shifts at our location at ${CAREERS_HOME_LOCATION}.`;

export const HIRING_PROCESS_TEXT =
  "Our hiring process has four stages: an initial screening, two interviews and an offer. Successful candidates provide a current Vulnerable Sector Check before their start date.";

export const WORK_AUTHORIZATION = "Legally eligible to work in Canada without sponsorship";

export const TRAVEL_REQUIREMENT = `Able to travel to partner sites in ${CAREER_AREAS_TEXT}`;

/**
 * Closing statements on every job description. The vacancy and AI lines are
 * the disclosures Ontario's Employment Standards Act asks of public job
 * postings (in force January 1, 2026). Update them if either fact changes.
 */
export const POSTING_DISCLOSURES = [
  "CODEship Academy is an equal opportunity employer. We welcome applications from all qualified candidates and do not discriminate on any ground protected by the Ontario Human Rights Code.",
  "Accommodations are available on request for candidates taking part in any part of the hiring process. If you need an accommodation, email admin@codeshipacademy.com and we will work with you to meet your needs.",
  "This posting is for a new position, not an existing vacancy.",
  "CODEship Academy does not use artificial intelligence to screen, assess or select applicants.",
];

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
    `Part-time hours: ${HOURS_TEXT}, with flexible scheduling`,
    "Travel allowance when travelling to partner sites",
    "The opportunity to grow your teaching career",
  ];
}

export const ROLES: CareerRole[] = [
  {
    slug: "senior-instructor",
    title: "Senior Instructor",
    hourlyRate: 35,
    summary: "Lead coding and robotics classes for students aged 4 to 16 at partner sites across the Greater Toronto Area.",
    aboutRole: [
      "We are hiring a Senior Instructor to lead coding and robotics classes for students aged 4 to 16. We are looking for an instructor who can travel: you will run classes of up to 20 students at our partner sites, as well as online, teaching with CODEship's own curriculum and software and our robotics kits.",
      `This is a part-time contract position (not permanent) starting immediately, at ${HOURS_TEXT}.`,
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
      "Experience working with children",
      TRAVEL_REQUIREMENT,
      WORK_AUTHORIZATION,
      "A current Vulnerable Sector Check, provided before your start date",
    ],
    preferred: ["Coding experience with JavaScript and Python", "Teaching experience"],
  },
  {
    slug: "assistant-instructor",
    title: "Assistant Instructor",
    hourlyRate: 20,
    summary: "Support the lead instructor in coding and robotics classes for students aged 4 to 16 at partner sites across the Greater Toronto Area.",
    aboutRole: [
      "We are hiring an Assistant Instructor to support our lead instructors in coding and robotics classes for students aged 4 to 16. We are looking for someone who can travel: you will work alongside the lead instructor in classes of up to 20 students at our partner sites, as well as online.",
      `The role is open to candidates who are earlier in their career: less experience is required. It is a part-time contract position (not permanent) starting immediately, at ${HOURS_TEXT}.`,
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
      "Experience working with children",
      TRAVEL_REQUIREMENT,
      WORK_AUTHORIZATION,
      "A current Vulnerable Sector Check, provided before your start date",
    ],
    preferred: ["Coding experience with JavaScript and Python", "Teaching experience"],
  },
];
