import { useTranslation } from "react-i18next";

import Alert from "../../ui/Alert";

type ApplicationRestrictionNoticeProps = {
  restrictionVerified: boolean;
  restrictionCheckFailed: boolean;
  restrictedByExistingApplication: boolean;
};

export default function ApplicationRestrictionNotice({
    restrictionVerified,
    restrictionCheckFailed,
    restrictedByExistingApplication
}: ApplicationRestrictionNoticeProps) {
  const { t } = useTranslation();

  if (restrictionCheckFailed) {
    return (
        <Alert
            variant="error"
            title={t("applications.restriction.verificationFailedTitle")}
        >
          {t("applications.restriction.verificationFailedDescription")}
        </Alert>
    );
  }

  if (!restrictionVerified) {
    return (
        <Alert variant="info">
          {t("applications.restriction.verifying")}
        </Alert>
    );
  }

  if (restrictedByExistingApplication) {
    return (
        <Alert
            variant="warning"
            title={t("applications.restriction.title")}
        >
          {t("applications.restriction.description")}
        </Alert>
    );
  }

  return null;
}
