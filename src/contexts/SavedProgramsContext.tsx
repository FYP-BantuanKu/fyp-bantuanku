import {
  createContext,
  useContext,
  type ReactNode,
} from "react";

import {
  useSavedPrograms,
  type UseSavedProgramsReturn,
} from "../hooks/programs/useSavedPrograms";

const SavedProgramsContext =
    createContext<UseSavedProgramsReturn | undefined>(
        undefined
    );

type SavedProgramsProviderProps = {
  children: ReactNode;
};

// Provide shared bookmark state
export function SavedProgramsProvider({
                                        children
                                      }: SavedProgramsProviderProps) {
  const savedPrograms = useSavedPrograms();

  return (
      <SavedProgramsContext.Provider value={savedPrograms}>
        {children}
      </SavedProgramsContext.Provider>
  );
}

// Access shared bookmark state
export function useSavedProgramsContext(): UseSavedProgramsReturn {
  const context = useContext(SavedProgramsContext);

  if (!context) {
    throw new Error(
        "useSavedProgramsContext must be used within SavedProgramsProvider."
    );
  }

  return context;
}
