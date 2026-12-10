import {
  canReapplyForProgram,
  getBlockingProgramApplication,
  getProgramApplicationActionLabel,
  hasBlockingExternalApplication,
} from "../../../src/utils/applications/applicationUtils";

import type {
  ApplicationSummary,
  ExternalApplicationSubmission,
  ExternalProviderStatus,
  ExternalSubmissionState,
} from "../../../src/types/applications";

function createApplication(
    overrides: Partial<ApplicationSummary> = {}
): ApplicationSummary {
  return {
    id: "application-1",
    profileId: "profile-1",
    programId: "program-1",
    programCode: "BA",
    programName: "Bantuan Am",
    agency: "JKM",
    status: "draft",
    currentStep: null,
    simulatedSubmittedAt: null,
    createdAt: "2026-12-01T00:00:00Z",
    updatedAt: "2026-12-01T00:00:00Z",
    externalSubmission: null,
    ...overrides,
  };
}

function createSubmission(
    providerStatus: ExternalProviderStatus | null,
    submissionState: ExternalSubmissionState = "submitted",
    provider: "str" | "jkm" = "jkm"
): ExternalApplicationSubmission {
  return {
    provider,
    submissionState,
    providerApplicationId: "external-1",
    referenceNo: "REF-001",
    providerStatus,
    submittedAt: "2026-12-01T00:00:00Z",
    providerUpdatedAt: null,
    lastSyncedAt: null,
  };
}

describe("canReapplyForProgram", () => {
  it.each(["str", "jkm"] as const)(
      "allows reapplication after %s rejection",
      provider => {
        expect(
            canReapplyForProgram(
                createApplication({
                  externalSubmission:
                      createSubmission(
                          "rejected",
                          "submitted",
                          provider
                      ),
                })
            )
        ).toBe(true);
      }
  );

  it("allows reapplication after JKM cancellation", () => {
    expect(
        canReapplyForProgram(
            createApplication({
              externalSubmission:
                  createSubmission("cancelled"),
            })
        )
    ).toBe(true);
  });

  it("does not allow STR cancellation as a terminal status", () => {
    expect(
        canReapplyForProgram(
            createApplication({
              externalSubmission:
                  createSubmission(
                      "cancelled",
                      "submitted",
                      "str"
                  ),
            })
        )
    ).toBe(false);
  });

  it.each([
    "submitted",
    "under_review",
    "additional_information_required",
    "approved",
  ] as const)(
      "prevents reapplication when provider status is %s",
      status => {
        expect(
            canReapplyForProgram(
                createApplication({
                  externalSubmission:
                      createSubmission(status),
                })
            )
        ).toBe(false);
      }
  );

  it.each([
    "pending",
    "unknown",
    "failed",
  ] as const)(
      "prevents reapplication when submission state is %s",
      state => {
        expect(
            canReapplyForProgram(
                createApplication({
                  externalSubmission:
                      createSubmission("rejected", state),
                })
            )
        ).toBe(false);
      }
  );

  it("does not allow reapplication from an existing draft", () => {
    expect(
        canReapplyForProgram(createApplication())
    ).toBe(false);
  });
});

describe("getBlockingProgramApplication", () => {
  it("returns null when no application exists", () => {
    expect(
        getBlockingProgramApplication([], "program-1")
    ).toBeNull();
  });

  it("returns an existing draft", () => {
    const draft = createApplication();

    expect(
        getBlockingProgramApplication(
            [draft],
            "program-1"
        )
    ).toEqual(draft);
  });

  it("ignores rejected applications", () => {
    const rejected = createApplication({
      externalSubmission: createSubmission("rejected"),
    });

    expect(
        getBlockingProgramApplication(
            [rejected],
            "program-1"
        )
    ).toBeNull();
  });

  it("prioritizes submitted applications over newer drafts", () => {
    const submitted = createApplication({
      id: "submitted-1",
      status: "simulated_submitted",
      externalSubmission: createSubmission("approved"),
    });

    const draft = createApplication({
      id: "draft-1",
      createdAt: "2026-12-05T00:00:00Z",
    });

    expect(
        getBlockingProgramApplication(
            [draft, submitted],
            "program-1"
        )
    ).toEqual(submitted);
  });

  it("prioritizes pending submissions over drafts", () => {
    const pending = createApplication({
      id: "pending-1",
      externalSubmission:
          createSubmission(null, "pending"),
    });

    const draft = createApplication({
      id: "draft-1",
    });

    expect(
        getBlockingProgramApplication(
            [draft, pending],
            "program-1"
        )
    ).toEqual(pending);
  });

  it("ignores applications belonging to other programs", () => {
    const application = createApplication({
      programId: "program-2",
    });

    expect(
        getBlockingProgramApplication(
            [application],
            "program-1"
        )
    ).toBeNull();
  });
});

describe("getProgramApplicationActionLabel", () => {
  it("returns Prepare Application for first-time applicants", () => {
    expect(
        getProgramApplicationActionLabel([], "program-1")
    ).toBe("programs.details.prepareApplication");
  });

  it("returns Resume Application for existing drafts", () => {
    expect(
        getProgramApplicationActionLabel(
            [createApplication()],
            "program-1"
        )
    ).toBe("applications.actions.resumeApplication");
  });

  it("returns Reapply after rejection", () => {
    expect(
        getProgramApplicationActionLabel(
            [
              createApplication({
                externalSubmission:
                    createSubmission("rejected"),
              }),
            ],
            "program-1"
        )
    ).toBe("programs.details.reapply");
  });

  it("returns Reapply after JKM cancellation", () => {
    expect(
        getProgramApplicationActionLabel(
            [
              createApplication({
                externalSubmission:
                    createSubmission("cancelled"),
              }),
            ],
            "program-1"
        )
    ).toBe("programs.details.reapply");
  });

  it("returns View Application for approved applications", () => {
    expect(
        getProgramApplicationActionLabel(
            [
              createApplication({
                status: "simulated_submitted",
                externalSubmission:
                    createSubmission("approved"),
              }),
            ],
            "program-1"
        )
    ).toBe("applications.actions.viewApplication");
  });

  it("returns Check Submission for pending submissions", () => {
    expect(
        getProgramApplicationActionLabel(
            [
              createApplication({
                externalSubmission:
                    createSubmission(null, "pending"),
              }),
            ],
            "program-1"
        )
    ).toBe("applications.actions.checkSubmission");
  });

  it("returns Recover Submission for unknown submissions", () => {
    expect(
        getProgramApplicationActionLabel(
            [
              createApplication({
                externalSubmission:
                    createSubmission(null, "unknown"),
              }),
            ],
            "program-1"
        )
    ).toBe("applications.actions.recoverSubmission");
  });
});

describe("hasBlockingExternalApplication", () => {
  const current = createApplication();

  it.each([
    "submitted",
    "under_review",
    "additional_information_required",
    "approved",
  ] as const)(
      "blocks submission when another application is %s",
      status => {
        const other = createApplication({
          id: "application-2",
          status: "simulated_submitted",
          externalSubmission: createSubmission(status),
        });

        expect(
            hasBlockingExternalApplication(
                current,
                [current, other]
            )
        ).toBe(true);
      }
  );

  it.each(["pending", "unknown"] as const)(
      "blocks submission when another submission is %s",
      state => {
        const other = createApplication({
          id: "application-2",
          externalSubmission:
              createSubmission(null, state),
        });

        expect(
            hasBlockingExternalApplication(current, [other])
        ).toBe(true);
      }
  );

  it.each(["rejected", "cancelled"] as const)(
      "allows submission when another JKM application is %s",
      status => {
        const other = createApplication({
          id: "application-2",
          status: "simulated_submitted",
          externalSubmission: createSubmission(status),
        });

        expect(
            hasBlockingExternalApplication(current, [other])
        ).toBe(false);
      }
  );

  it("ignores the current application", () => {
    const submitted = createApplication({
      status: "simulated_submitted",
      externalSubmission: createSubmission("submitted"),
    });

    expect(
        hasBlockingExternalApplication(
            submitted,
            [submitted]
        )
    ).toBe(false);
  });

  it("does not block submission because of another draft", () => {
    expect(
        hasBlockingExternalApplication(
            current,
            [
              createApplication({
                id: "application-2",
              }),
            ]
        )
    ).toBe(false);
  });

  it("ignores applications belonging to other programs", () => {
    const other = createApplication({
      id: "application-2",
      programId: "program-2",
      status: "simulated_submitted",
      externalSubmission: createSubmission("approved"),
    });

    expect(
        hasBlockingExternalApplication(current, [other])
    ).toBe(false);
  });

  it("ignores applications belonging to other applicants", () => {
    const other = createApplication({
      id: "application-2",
      profileId: "profile-2",
      status: "simulated_submitted",
      externalSubmission: createSubmission("approved"),
    });

    expect(
        hasBlockingExternalApplication(current, [other])
    ).toBe(false);
  });
});
