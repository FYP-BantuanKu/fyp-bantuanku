import {
  createContext,
  useContext,
  type ReactNode
} from "react";

import {
  useEligibility,
  type UseEligibilityReturn
} from "../hooks/eligibility/useEligibility";

const EligibilityContext = createContext<UseEligibilityReturn | undefined>(undefined);

type EligibilityProviderProps = {
  children: ReactNode;
};

export default function EligibilityProvider({
    children
}: EligibilityProviderProps) {
  const eligibility = useEligibility();

  return (
      <EligibilityContext.Provider value={eligibility}>
        {children}
      </EligibilityContext.Provider>
  );
}

export function useEligibilityContext(): UseEligibilityReturn {
  const context = useContext(EligibilityContext);

  if (!context) {
    throw new Error("useEligibilityContext must be used within an EligibilityProvider");
  }

  return context;
}
