import { useCallback } from "react";

import type { SavedProgram } from "../../types/programs";

import {
  getSavedPrograms,
  saveProgram,
  removeSavedProgram,
} from "../../services/programs/savedProgramService";

import { useAsyncCollection } from "../common/useAsyncCollection";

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
  const {
    items: savedPrograms,
    loading,
    refreshing,
    error,
    hasLoaded,
    getItems,
    updateItems,
    isItemLoading: isBookmarkLoading,
    beginMutation,
    refreshItems: refreshSavedPrograms,
  } = useAsyncCollection<SavedProgram>({
    fetchItems: getSavedPrograms,
    errorMessage: "Unable to load saved programs.",
    allowConcurrentMutations: true,
  });

  // Check whether a program is saved
  const isSaved = useCallback((
      programId: string
  ): boolean => {
    return savedPrograms.some(
        (program) => program.programId === programId
    );
  }, [savedPrograms]);

  // Save or remove a program
  const toggleSavedProgram = useCallback(async (
      programId: string
  ): Promise<SavedProgramMutationResult> => {
    const mutation = beginMutation(programId);

    if (!mutation) {
      return "ignored";
    }

    const alreadySaved = getItems().some(
        (program) => program.programId === programId
    );

    try {
      if (alreadySaved) {
        await removeSavedProgram(programId);

        if (!mutation.isCurrentLifecycle()) {
          return "ignored";
        }

        updateItems((previous) =>
            previous.filter(
                (program) => program.programId !== programId
            )
        );

        return "removed";
      }

      const result = await saveProgram(programId);

      if (!mutation.isCurrentLifecycle()) {
        return "ignored";
      }

      updateItems((previous) => [
        result,
        ...previous.filter(
            (program) => program.programId !== programId
        ),
      ]);

      return "saved";
    } catch (error) {
      if (!mutation.isCurrentLifecycle()) {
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
      mutation.finish();
    }
  }, [beginMutation, getItems, updateItems]);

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
