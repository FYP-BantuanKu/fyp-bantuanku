import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import type { SavedProgram } from "../../types/programs";

import {
  getSavedPrograms,
  saveProgram,
  removeSavedProgram,
} from "../../services/programs/savedProgramService";

export type SavedProgramMutationResult =
    | "saved"
    | "removed"
    | "failed"
    | "ignored";

export type UseSavedProgramsReturn = {
  savedPrograms: SavedProgram[];
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  hasLoaded: boolean;
  isSaved: (programId: string) => boolean;
  isBookmarkLoading: (programId: string) => boolean;
  refreshSavedPrograms: () => Promise<void>;
  toggleSavedProgram: (
      programId: string
  ) => Promise<SavedProgramMutationResult>;
};

export function useSavedPrograms(): UseSavedProgramsReturn {
  const [savedPrograms, setSavedPrograms] =
      useState<SavedProgram[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasLoaded, setHasLoaded] = useState(false);

  const [pendingProgramIds, setPendingProgramIds] =
      useState<Set<string>>(new Set());

  const savedProgramsRef = useRef<SavedProgram[]>([]);
  const pendingProgramIdsRef = useRef<Set<string>>(new Set());

  const loadingRef = useRef(false);
  const hasLoadedRef = useRef(false);
  const requestIdRef = useRef(0);
  const lifecycleRef = useRef(0);
  const mountedRef = useRef(false);

  // Synchronize bookmark state
  const updateSavedPrograms = useCallback((
      updater: (previous: SavedProgram[]) => SavedProgram[]
  ) => {
    const updated = updater(savedProgramsRef.current);

    savedProgramsRef.current = updated;
    setSavedPrograms(updated);
  }, []);

  // Retrieve saved programs
  const loadSavedPrograms = useCallback(async (
      refresh = false
  ): Promise<void> => {
    if (
        !mountedRef.current ||
        loadingRef.current ||
        pendingProgramIdsRef.current.size > 0
    ) {
      return;
    }

    const requestId = ++requestIdRef.current;

    loadingRef.current = true;
    setError(null);

    if (refresh && hasLoadedRef.current) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const result = await getSavedPrograms();

      if (
          !mountedRef.current ||
          requestId !== requestIdRef.current
      ) {
        return;
      }

      updateSavedPrograms(() => result);

      hasLoadedRef.current = true;
      setHasLoaded(true);
    } catch (error) {
      if (
          !mountedRef.current ||
          requestId !== requestIdRef.current
      ) {
        return;
      }

      const message =
          error instanceof Error
              ? error.message
              : "Unable to load saved programs.";

      setError(message);

      if (__DEV__) {
        console.error(
            "Failed to load saved programs:",
            error
        );
      }
    } finally {
      if (
          mountedRef.current &&
          requestId === requestIdRef.current
      ) {
        loadingRef.current = false;
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [updateSavedPrograms]);

  // Load bookmarks when the hook mounts
  useEffect(() => {
    mountedRef.current = true;

    void loadSavedPrograms();

    return () => {
      mountedRef.current = false;

      requestIdRef.current += 1;
      lifecycleRef.current += 1;

      loadingRef.current = false;
      pendingProgramIdsRef.current.clear();
    };
  }, [loadSavedPrograms]);

  // Refresh saved programs
  const refreshSavedPrograms = useCallback(
      async (): Promise<void> => {
        await loadSavedPrograms(true);
      },
      [loadSavedPrograms]
  );

  // Check whether a program is saved
  const isSaved = useCallback((
      programId: string
  ): boolean => {
    return savedPrograms.some(
        (program) => program.programId === programId
    );
  }, [savedPrograms]);

  // Check whether a bookmark is being updated
  const isBookmarkLoading = useCallback((
      programId: string
  ): boolean => {
    return pendingProgramIds.has(programId);
  }, [pendingProgramIds]);

  // Save or remove a program
  const toggleSavedProgram = useCallback(async (
      programId: string
  ): Promise<SavedProgramMutationResult> => {
    if (
        !mountedRef.current ||
        !hasLoadedRef.current ||
        loadingRef.current ||
        pendingProgramIdsRef.current.has(programId)
    ) {
      return "ignored";
    }

    const lifecycleId = lifecycleRef.current;

    pendingProgramIdsRef.current.add(programId);

    setPendingProgramIds(
        new Set(pendingProgramIdsRef.current)
    );

    const alreadySaved = savedProgramsRef.current.some(
        (program) => program.programId === programId
    );

    const isCurrentLifecycle = () =>
        mountedRef.current &&
        lifecycleId === lifecycleRef.current;

    try {
      if (alreadySaved) {
        await removeSavedProgram(programId);

        if (!isCurrentLifecycle()) {
          return "ignored";
        }

        updateSavedPrograms((previous) =>
            previous.filter(
                (program) => program.programId !== programId
            )
        );

        return "removed";
      }

      const result = await saveProgram(programId);

      if (!isCurrentLifecycle()) {
        return "ignored";
      }

      updateSavedPrograms((previous) => [
        result,
        ...previous.filter(
            (program) => program.programId !== programId
        ),
      ]);

      return "saved";
    } catch (error) {
      if (!isCurrentLifecycle()) {
        return "ignored";
      }

      if (__DEV__) {
        console.error(
            "Failed to update saved program:",
            error
        );
      }

      return "failed";
    } finally {
      if (isCurrentLifecycle()) {
        pendingProgramIdsRef.current.delete(programId);

        setPendingProgramIds(
            new Set(pendingProgramIdsRef.current)
        );
      }
    }
  }, [updateSavedPrograms]);

  return {
    savedPrograms,
    loading,
    refreshing,
    error,
    hasLoaded,
    isSaved,
    isBookmarkLoading,
    refreshSavedPrograms,
    toggleSavedProgram,
  };
}
