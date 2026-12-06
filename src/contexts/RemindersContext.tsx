import {
  createContext,
  useContext,
  type ReactNode
} from "react";

import {
  useReminders,
  type UseRemindersReturn
} from "../hooks/reminders/useReminders";

type RemindersProviderProps = {
  children: ReactNode;
  userId: string
};

const RemindersContext = createContext<UseRemindersReturn | undefined>(undefined);

export function RemindersProvider({
    children,
    userId
}: RemindersProviderProps) {
  const value = useReminders(userId);

  return (
      <RemindersContext.Provider value={value}>
        {children}
      </RemindersContext.Provider>
  );
}

export function useRemindersContext(): UseRemindersReturn {
  const context = useContext(RemindersContext);

  if (!context) {
    throw new Error("useRemindersContext must be used within a RemindersProvider.");
  }

  return context;
}
