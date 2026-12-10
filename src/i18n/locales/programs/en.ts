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
    loadProgramDetails: "Unable to retrieve program information. Please try again.",
    refreshProgramDetails: "Unable to refresh program information. Previously retrieved information is being displayed.",
    partialProgramDetails: "Some program information could not be updated. Previously retrieved information is displayed where available.",
  },
};

export default programs;
