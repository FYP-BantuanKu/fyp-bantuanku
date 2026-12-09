import { useEffect, useState } from "react";

type UseApplicationSectionsOptions = {
  alreadySubmitted?: boolean;
  confirmationExpanded?: boolean;
};

export default function useApplicationSections({
    alreadySubmitted = false,
    confirmationExpanded = false
}: UseApplicationSectionsOptions = {}) {
  const [showApplicantDetails, setShowApplicantDetails] = useState(false);
  const [showReadiness, setShowReadiness] = useState(true);
  const [showSupportingDocuments, setShowSupportingDocuments] = useState(false);
  const [showPreliminaryEligibility, setShowPreliminaryEligibility] = useState(false);
  const [showConfirmationDetails, setShowConfirmationDetails] = useState(confirmationExpanded);
  const [showProgramSpecificData, setShowProgramSpecificData] = useState(true);

  // Collapse application sections when submission is confirmed.
  useEffect(() => {
    if (!alreadySubmitted) {
      return;
    }

    setShowApplicantDetails(false);
    setShowReadiness(false);
    setShowSupportingDocuments(false);
    setShowPreliminaryEligibility(false);
    setShowConfirmationDetails(false);
    setShowProgramSpecificData(false);
  }, [alreadySubmitted]);

  return {
    showApplicantDetails,
    setShowApplicantDetails,
    showReadiness,
    setShowReadiness,
    showSupportingDocuments,
    setShowSupportingDocuments,
    showPreliminaryEligibility,
    setShowPreliminaryEligibility,
    showConfirmationDetails,
    setShowConfirmationDetails,
    showProgramSpecificData,
    setShowProgramSpecificData
  };
}
