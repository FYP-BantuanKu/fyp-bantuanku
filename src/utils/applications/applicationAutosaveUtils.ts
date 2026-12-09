import type {
  JkmApplicationDraftData,
} from "../../types/applications";

import type {
  ApplicationAutosaveStatus,
} from "../../types/applicationAutosave";

// Compare JSON-compatible values independently of object key order
function areJsonValuesEqual(
    previous: unknown,
    current: unknown
): boolean {
  if (Object.is(previous, current)) {
    return true;
  }

  if (
      previous === null ||
      current === null ||
      typeof previous !== "object" ||
      typeof current !== "object"
  ) {
    return false;
  }

  if (Array.isArray(previous) || Array.isArray(current)) {
    return (
        Array.isArray(previous) &&
        Array.isArray(current) &&
        previous.length === current.length &&
        previous.every((value, index) =>
            areJsonValuesEqual(value, current[index])
        )
    );
  }

  const previousRecord = previous as Record<string, unknown>;
  const currentRecord = current as Record<string, unknown>;

  const previousKeys = Object.keys(previousRecord);
  const currentKeys = Object.keys(currentRecord);

  return (
      previousKeys.length === currentKeys.length &&
      previousKeys.every((key) =>
          Object.prototype.hasOwnProperty.call(
              currentRecord,
              key
          ) &&
          areJsonValuesEqual(
              previousRecord[key],
              currentRecord[key]
          )
      )
  );
}

// Compare programme-specific application drafts
export function areJkmApplicationDraftsEqual(
    previous: JkmApplicationDraftData | null,
    current: JkmApplicationDraftData | null
): boolean {
  return areJsonValuesEqual(previous, current);
}

// Compare supporting document selections independently of order
export function areSupportingDocumentSelectionsEqual(
    previous: string[],
    current: string[]
): boolean {
  const previousIds = new Set(previous);
  const currentIds = new Set(current);

  return (
      previousIds.size === currentIds.size &&
      [...previousIds].every((id) =>
          currentIds.has(id)
      )
  );
}

// Combine independent application autosave states
export const getCombinedApplicationAutosaveStatus = (
    ...statuses: ApplicationAutosaveStatus[]
): ApplicationAutosaveStatus => {
  if (statuses.includes("error")) {
    return "error";
  }

  if (statuses.includes("saving")) {
    return "saving";
  }

  if (statuses.includes("pending")) {
    return "pending";
  }

  if (statuses.includes("saved")) {
    return "saved";
  }

  return "idle";
};
