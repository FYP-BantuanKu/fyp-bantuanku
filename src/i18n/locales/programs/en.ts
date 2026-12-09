import type { ProgramContentMap } from "../../../types/programs";

const content: ProgramContentMap = {
  BA: {
    description: "Financial assistance for individuals and families in need residing in the Federal Territories.",

    benefitSummary: "RM150 to RM500 per month per family",

    eligibilityRequirements: [
      "Malaysian citizen residing in the Federal Territories.",
      "Household income does not exceed the current Hardcore Poor Household Average Poverty Line (PGK) or Hardcore Poor Per-Capita Average PGK.",
      "Individuals and families in need who are not covered under other JKM monthly assistance schemes.",
      "Additional circumstances such as economic hardship, health conditions and dependents may be considered by JKM."
    ],

    benefits: [
      "Minimum assistance of RM150 per month per family.",
      "Maximum assistance of RM500 per month per family."
    ],

    requiredDocuments: [
      "Copy of the applicant's MyKad.",
      "Copies of identification documents for applicable family members living with the applicant.",
      "Copies of birth certificates for children or family members, where applicable.",
      "Copy of salary statement, where applicable.",
      "Other relevant supporting documents, where required."
    ],

    applicationProcedures: [
      "Register an application through eBantuanJKM or complete the JKM financial assistance application form.",
      "Provide the required application information.",
      "Prepare and submit the applicable supporting documents to the relevant JKM office.",
      "Undergo investigation and means-tested assessment by JKM."
    ],

    applicationPeriod: "No fixed annual application deadline was identified in the reviewed official sources.",

    notes: [
      "The final assistance amount is subject to JKM assessment.",
      "Refer to JKM or eBantuanJKM for the latest application requirements."
    ]
  },

  BAT: {
    description: "Assistance for eligible individuals requiring prosthetic devices or assistive equipment.",

    benefitSummary: "One-off assistance of up to RM20,000, subject to approval",

    eligibilityRequirements: [
      "Malaysian citizen residing in Malaysia.",
      "Belongs to a JKM target group.",
      "Household income does not exceed the current Poor Household Average Poverty Line (PGK) or Poor Per-Capita Average PGK.",
      "Recommended by a government or private medical officer, medical specialist or JKM officer according to the type of disability.",
      "Other cases in need may be considered subject to the applicable approval authority."
    ],

    benefits: [
      "One-off assistance based on the actual determined cost of the required prosthetic or assistive equipment.",
      "Assistance of up to RM10,000 may be approved through the applicable BAT approval process.",
      "Assistance exceeding RM10,000 and up to RM20,000 requires higher-level approval.",
      "The maximum assistance amount documented in the reviewed sources is RM20,000."
    ],

    requiredDocuments: [
      "Copy of the applicant's MyKad.",
      "Copies of identification documents for family members living with the applicant, where applicable.",
      "Registered OKU card or temporary OKU registration slip.",
      "Household income statement, employer income confirmation or income declaration, where applicable.",
      "Copy of a utility bill for address verification.",
      "Medical confirmation, supporting letter or recommendation from a doctor or medical specialist.",
      "Quotation for the requested prosthetic or assistive equipment.",
      "Other relevant supporting documents, where required."
    ],

    applicationProcedures: [
      "Register an application through eBantuanJKM or prepare a physical application.",
      "Provide the required application information.",
      "For online applications, attend the relevant JKM office within 14 days.",
      "Submit the applicable supporting documents.",
      "Undergo assessment by JKM.",
      "Await a decision from the applicable BAT approval authority."
    ],

    applicationPeriod: "No fixed annual application deadline was identified in the reviewed official sources.",

    notes: [
      "The approved amount depends on the equipment cost and applicable approval authority.",
      "JKM's service charter states that application status is communicated within 30 days of receiving a complete application.",
      "After receiving assistance, recipients may be required to provide an acknowledgement of receipt, purchase receipt or invoice, and photographs of the purchased equipment.",
      "Refer to JKM for the latest application requirements."
    ]
  },

  BPT: {
    description: "Financial assistance for eligible patients and caregivers requiring ongoing care or continuous medical treatment.",

    benefitSummary: "RM500 per month per recipient",

    eligibilityRequirements: [
      "Malaysian citizen residing in Malaysia.",
      "Monthly household income does not exceed RM5,000.",
      "Meets at least one of the following patient or caregiver categories.",
      "A caregiver providing intensive care to a bedridden person with disabilities (OKU) or bedridden chronic patient.",
      "A non-bedridden chronic patient requiring continuous treatment for at least three months.",
      "A bedridden person with disabilities or bedridden chronic patient who has no caregiver or whose caregiver is not a Malaysian citizen. Assistance may be provided in the patient's own name."
    ],

    benefits: [
      "Monthly assistance of RM500 per recipient.",
      "A caregiver may care for more than one eligible person.",
      "The assistance amount may depend on the number of eligible persons receiving care."
    ],

    requiredDocuments: [
      "Copy of the applicant's MyKad.",
      "Copy of the patient's MyKad or MyKid.",
      "Copies of MyKad or MyKid for family members living with the applicant.",
      "OKU card or temporary OKU registration slip, where applicable.",
      "Income statement or employer income confirmation, where applicable.",
      "Verified income declaration for self-employed applicants, where applicable.",
      "Medical treatment confirmation from a registered government or private medical specialist or medical officer.",
      "For non-bedridden chronic patients, medical confirmation that continuous treatment is required for at least three months.",
      "Copy of a utility bill for address verification.",
      "Copy of the latest bank statement or bank-account verification slip.",
      "Other relevant supporting documents, where required."
    ],

    applicationProcedures: [
      "Register an application through eBantuanJKM or complete the applicable JKM financial assistance application form.",
      "Provide the required applicant, patient and caregiver information, where applicable.",
      "For online applications, attend the relevant JKM office within 14 days.",
      "Submit the applicable supporting documents.",
      "Undergo investigation and means-tested assessment by JKM."
    ],

    applicationPeriod:
        "No fixed annual application deadline was identified. Applicants applying online must attend the relevant JKM office within 14 days.",

    notes: [
      "Medical confirmation letters must not be more than two years old according to the reviewed program information.",
      "JKM may require an investigation report confirming the patient's bedridden condition.",
      "Failure to attend the relevant JKM office within 14 days may result in cancellation of an online application.",
      "The reviewed online application pilot covers Perlis, Kuala Lumpur, Labuan, Selangor and Kedah.",
      "Refer to JKM for the latest online application availability and requirements."
    ]
  },

  BWE: {
    description: "Monthly financial assistance for eligible elderly individuals aged 60 years and above.",

    benefitSummary: "RM600 per month per recipient",

    eligibilityRequirements: [
      "Malaysian citizen residing in Malaysia.",
      "Aged 60 years and above, calculated based on the year of birth.",
      "Household income does not exceed the current Hardcore Poor Household Average Poverty Line (PGK) or Hardcore Poor Per-Capita Average PGK.",
      "Not residing in a JKM-operated institution or a day or residential care centre that receives a ration grant and provides facilities or services free of charge."
    ],

    benefits: [
      "Monthly financial assistance of RM600 per recipient."
    ],

    requiredDocuments: [
      "Copy of the applicant's MyKad.",
      "Copies of MyKad or MyKid for family members living with the applicant.",
      "Employer income statement or income declaration.",
      "Verified income declaration for self-employed applicants, where applicable.",
      "Copy of a utility bill for address verification.",
      "Copy of the latest bank statement or bank-account verification.",
      "Other relevant supporting documents, where required."
    ],

    applicationProcedures: [
      "Register an application through eBantuanJKM or complete the JKM financial assistance application form.",
      "Provide the required application information.",
      "Prepare and submit the applicable supporting documents to the relevant JKM office.",
      "Undergo investigation and means-tested assessment by JKM."
    ],

    applicationPeriod:
        "No fixed annual application deadline was identified in the reviewed official sources.",

    notes: [
      "An elderly person without children may still be considered when living with or depending on other family members or a caregiver whose income exceeds the applicable PGK threshold.",
      "Special circumstances are subject to further assessment by JKM.",
      "Refer to JKM for the latest application requirements."
    ]
  },

  STR: {
    description: "Government financial assistance for eligible households, elderly individuals without spouses and single individuals.",

    benefitSummary: "Category-dependent financial assistance under STR 2026",

    eligibilityRequirements: [
      "Household category:",
      "Malaysian citizen residing in Malaysia.",
      "Gross monthly household income of RM5,000 or below.",
      "Married couples or single parents, widows or widowers with eligible children.",

      "Elderly without spouse category:",
      "Malaysian citizen residing in Malaysia.",
      "Aged 60 years and above.",
      "Gross monthly income of RM5,000 or below.",
      "Single, widowed or widower without children.",

      "Single category:",
      "Malaysian citizen residing in Malaysia.",
      "Single or single parent, widow or widower without children.",
      "Aged 21 to 59 years, or 19 years and above for persons with disabilities (OKU).",
      "Not a full-time student at a public or private higher education institution.",
      "Gross monthly income of RM2,500 or below."
    ],

    benefits: [
      "Households with monthly income of RM2,500 or below:",
      "No children: Up to RM700 per year.",
      "1 to 2 children: Up to RM1,200 per year.",
      "3 to 4 children: Up to RM1,700 per year.",
      "5 or more children: Up to RM2,200 per year.",

      "Households with monthly income of RM2,501 to RM5,000:",
      "No children: Up to RM200 per year.",
      "1 to 2 children: Up to RM450 per year.",
      "3 to 4 children: Up to RM700 per year.",
      "5 or more children: Up to RM950 per year.",

      "Elderly without spouse:",
      "Monthly income of RM5,000 or below: Up to RM600 per year.",

      "Single recipients:",
      "RM600 per year through Sumbangan Asas Rahmah (SARA), equivalent to RM50 per month."
    ],

    requiredDocuments: [
      "Applicant's supporting documents, where applicable:",
      "Marriage certificate.",
      "Spouse's death certificate.",
      "Divorce certificate or applicable court-issued divorce documentation.",

      "Spouse's supporting documents, where applicable:",
      "MyKad, MyPR, MyKAS or another accepted identification document.",

      "Biological child's supporting documents, where applicable:",
      "MyKad or MyKid.",
      "Birth certificate issued by JPN.",

      "Adopted child's supporting documents, where applicable:",
      "MyKad or MyKid.",
      "Adoption registration certificate issued by JPN."
    ],

    applicationProcedures: [
      "Access the official STR application portal or obtain the applicable paper application form.",
      "Provide applicant information.",
      "Provide spouse information, where applicable.",
      "Provide child information, where applicable.",
      "Prepare the applicable supporting documents.",
      "Provide next-of-kin information.",
      "Review and submit the application."
    ],

    applicationPeriod:
        "STR 2026 applications are open throughout the year beginning from 13 October 2025. Applications are assessed in phases.",

    notes: [
      "Assistance amounts depend on the approved recipient category, income and number of eligible children.",
      "STR payments are distributed in phases. Payments from phases before application approval are not included.",
      "Applicable STR cash payments may be credited to a registered bank account or collected through Bank Simpanan Nasional (BSN).",
      "Eligible single recipients receive assistance through SARA rather than the standard STR cash payment method.",
      "The official STR online application guide specifies PDF, JPG, JPEG and PNG documents of less than 3 MB per file.",
      "Refer to the official STR portal for the latest phase processing dates and application requirements."
    ]
  }
};

const programs = {
  title: "Aid Programs",
  subtitle: "Discover government assistance that may match your needs.",

  loading: "Loading aid programs...",
  viewDetails: "View Details",

  search: {
    placeholder: "Search aid programs",
    noResults: "No Programs Found",
    noResultsDescription:
        "Try searching using a different program name or keyword.",
    clear: "Clear Search"
  },

  sort: {
    title: "Sort By",
    relevance: "Relevance",
    name_asc: "Name (A–Z)",
    name_desc: "Name (Z–A)"
  },

  status: {
    not_assessed: "Not Assessed",
    assessment_failed: "Assessment Unavailable"
  },

  category: {
    welfare_assistance: "Welfare Assistance",
    financial_assistance: "Financial Assistance",
    other: "Other Assistance"
  },

  details: {
    title: "Program Details",

    overview: "Overview",
    myEligibility: "My Eligibility",

    agency: "Administered By",
    category: "Category",

    assistanceAmount: "Assistance Amount",
    eligibilityRequirements: "Eligibility Requirements",
    benefits: "Benefits",
    requiredDocuments: "Required Documents",
    applicationProcedures: "Application Procedures",
    applicationPeriod: "Application Period",
    notes: "Important Notes",

    officialSources: "Official Sources",
    officialWebsite: "Official Application Website",
    visitWebsite: "Visit Official Website",

    lastReviewed: "Information Last Reviewed",
    informationUnavailable: "Information is currently unavailable.",

    applyNow: "Apply Now",
    prepareApplication: "Prepare Application",

    reapply: "Reapply",
    checkingApplications: "Checking Applications...",

    informationDisclaimer:
        "Program information is provided for general guidance. Refer to the relevant government agency for the latest requirements.",

    simulationNotice:
        "Applications submitted through BantuanKu are part of a simulated application workflow and are not official government applications."
  },

  eligibility: {
    title: "Preliminary Eligibility",

    checkEligibility: "Check My Eligibility",
    recheckEligibility: "Recheck Eligibility",
    checking: "Checking eligibility...",

    assessmentCard: {
      label: "Eligibility Check",

      title: "Discover your eligibility",
      description: "Find assistance that may be right for you.",

      checkingTitle: "Checking eligibility",
      checkingDescription: "Assessing your personal circumstances...",

      completedTitle: "Your results are ready",
      completedDescription: "{{eligible}} potentially eligible · {{assessed}} programs assessed",

      partialTitle: "Your assessment overview",
      partialDescription: "{{assessed}} of {{total}} programs assessed",

      failedTitle: "Assessment incomplete",
      failedDescription: "We couldn't complete your assessment. Please try again.",
    },

    notAssessedDescription: "Check your preliminary eligibility to find out whether this program may match your circumstances.",

    assessmentFailedDescription: "We couldn't complete your eligibility assessment. Please try again.",

    missingInformation: "Missing Information",
    unmetConditions: "Unmet Conditions",
    manualVerification: "Manual Verification Required",

    completeQuestionnaire: "Complete Questionnaire",
    updateQuestionnaire: "View or Update Answers",

    disclaimer:
        "This is a preliminary assessment provided by BantuanKu. Final eligibility and approval are determined by the relevant government agency."
  },

  bookmarks: {
    title: "Saved Programs",
    subtitle: "Access the aid programs you have saved.",

    save: "Save Program",
    remove: "Remove Saved Program",

    saved: "Program Saved",
    removed: "Program Removed",

    emptyTitle: "No Saved Programs",
    emptyDescription: "Save aid programs to access them easily later.",

    browsePrograms: "Browse Aid Programs"
  },

  empty: {
    title: "No Aid Programs Available",
    description: "There are currently no aid programs available. Please check again later."
  },

  errors: {
    loadTitle: "Unable to Load Aid Programs",
    loadDescription: "We couldn't retrieve the aid programs. Please check your connection and try again.",

    programNotFound: "This aid program is currently unavailable.",
    assessmentFailed: "We couldn't complete your eligibility assessment. Please try again.",
    loadBookmarks: "We couldn't retrieve your saved programs. Please try again.",
    saveBookmark: "We couldn't save this program. Please try again.",
    removeBookmark: "We couldn't remove this saved program. Please try again.",
    openWebsite: "We couldn't open the official website.",

    loadApplications: "Unable to retrieve your existing applications. Please try again.",
  },

  content
};

export default programs;
