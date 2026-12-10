import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import {
  APPLICATION_AUTOSAVE_DEBOUNCE_MS,
} from "../../constants/applications/applicationAutosave";

import type {
  ApplicationAutosaveOptions,
  ApplicationAutosaveResult,
  ApplicationAutosaveStatus,
} from "../../types/applicationAutosave";

export function useApplicationAutosave<T>({
    enabled,
    onSave,
    isEqual,
    debounceMs = APPLICATION_AUTOSAVE_DEBOUNCE_MS
}: ApplicationAutosaveOptions<T>): ApplicationAutosaveResult<T> {
  const [status, setStatus] = useState<ApplicationAutosaveStatus>("idle");

  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const [isSaving, setIsSaving] = useState(false);

  const initializedRef = useRef(false);
  const mountedRef = useRef(true);

  const latestValueRef = useRef<T | undefined>(undefined);
  const savedValueRef = useRef<T | undefined>(undefined);
  const persistenceUncertainRef = useRef(false);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pendingSaveRef = useRef<Promise<boolean> | null>(null);

  const enabledRef = useRef(enabled);
  const onSaveRef = useRef(onSave);
  const isEqualRef = useRef(isEqual);

  useLayoutEffect(() => {
    enabledRef.current = enabled;
    onSaveRef.current = onSave;
    isEqualRef.current = isEqual;
  }, [enabled, onSave, isEqual]);

  // Cancel the scheduled autosave
  const clearTimer = useCallback((): void => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  // Compare the current value with the persisted snapshot
  const isDirty = useCallback((): boolean => {
    if (!initializedRef.current) {
      return false;
    }

    return (
        persistenceUncertainRef.current ||
        !isEqualRef.current(
            savedValueRef.current as T,
            latestValueRef.current as T,
        )
    );
  }, []);

  // Synchronize the unsaved changes state
  const synchronizeDirtyState = useCallback((): boolean => {
    const dirty = isDirty();

    if (mountedRef.current) {
      setHasUnsavedChanges(dirty);
    }

    return dirty;
  }, [isDirty]);

  // Initialize the current and persisted values
  const initialize = useCallback((value: T): void => {
    if (pendingSaveRef.current) {
      throw new Error(
          "Cannot initialize while an autosave is in progress.",
      );
    }

    clearTimer();

    initializedRef.current = true;
    latestValueRef.current = value;
    savedValueRef.current = value;
    persistenceUncertainRef.current = false;

    if (mountedRef.current) {
      setHasUnsavedChanges(false);
      setIsSaving(false);
      setStatus("idle");
    }
  }, [clearTimer]);

  // Persist all outstanding changes sequentially
  const flush = useCallback(async (): Promise<boolean> => {
    clearTimer();

    if (pendingSaveRef.current) {
      return pendingSaveRef.current;
    }

    if (!initializedRef.current || !isDirty()) {
      return true;
    }

    if (!enabledRef.current || !mountedRef.current) {
      return false;
    }

    setIsSaving(true);
    setStatus("saving");

    const saveOperation = async (): Promise<boolean> => {
      try {
        while (isDirty()) {
          if (!enabledRef.current || !mountedRef.current) {
            if (mountedRef.current) {
              setStatus("pending");
            }

            return false;
          }

          // Capture the value being persisted
          const value = latestValueRef.current as T;

          await onSaveRef.current(value);

          // Acknowledge only confirmed persistence
          savedValueRef.current = value;
          persistenceUncertainRef.current = false;

          synchronizeDirtyState();
        }

        if (mountedRef.current) {
          setStatus("saved");
        }

        return true;
      } catch {
        // The database write may have succeeded
        // even when its response was not received
        persistenceUncertainRef.current = true;

        synchronizeDirtyState();

        if (mountedRef.current) {
          setStatus("error");
        }

        return false;
      } finally {
        pendingSaveRef.current = null;

        if (mountedRef.current) {
          setIsSaving(false);
        }
      }
    };

    const operation = Promise.resolve()
        .then(saveOperation);

    pendingSaveRef.current = operation;

    return operation;
  }, [
    clearTimer,
    isDirty,
    synchronizeDirtyState,
  ]);

  // Schedule persistence after the applicant stops editing
  const scheduleSave = useCallback((): void => {
    clearTimer();

    if (
        !enabledRef.current ||
        !initializedRef.current ||
        !mountedRef.current ||
        !isDirty() ||
        pendingSaveRef.current
    ) {
      return;
    }

    setStatus("pending");

    timerRef.current = setTimeout(() => {
      timerRef.current = null;

      void flush();
    }, debounceMs);
  }, [
    clearTimer,
    debounceMs,
    flush,
    isDirty,
  ]);

  // Record the latest application value
  const update = useCallback((value: T): void => {
    if (!initializedRef.current || !mountedRef.current) {
      return;
    }

    latestValueRef.current = value;

    const dirty = synchronizeDirtyState();

    // The active save operation will process the latest value
    if (pendingSaveRef.current) {
      return;
    }

    if (!dirty) {
      clearTimer();
      setStatus("saved");

      return;
    }

    setStatus("pending");

    scheduleSave();
  }, [
    clearTimer,
    scheduleSave,
    synchronizeDirtyState,
  ]);

  // Retry a failed save
  const retry = useCallback(async (): Promise<boolean> => {
    return flush();
  }, [flush]);

  // Resume pending changes when autosaving becomes available
  useEffect(() => {
    if (!enabled) {
      clearTimer();

      return;
    }

    scheduleSave();
  }, [
    enabled,
    clearTimer,
    scheduleSave,
  ]);

  // Cancel scheduled saves and wait for active persistence
  const waitForPendingSave = useCallback(async (): Promise<void> => {
    clearTimer();

    const operation = pendingSaveRef.current;

    if (operation) {
      await operation;
    }
  }, [clearTimer]);

  // Prevent scheduled operations after unmounting
  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      clearTimer();
    };
  }, [clearTimer]);

  return {
    status,
    hasUnsavedChanges,
    isSaving,
    initialize,
    update,
    flush,
    retry,
    waitForPendingSave,
  };
}
