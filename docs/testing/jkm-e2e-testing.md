# JKM Deployed End-to-End Testing

## Overview

This document records the deployed end-to-end testing approach used to verify the integration between BantuanKu and the JKM Mock services.

The tests verify application preparation, preliminary eligibility assessment, external submission, submission persistence,
duplicate protection and external application status synchronization.

The testing process uses fictional applicants and simulated government services. It does not involve actual government application
submissions or official eligibility decisions.

## Testing Environment

| Component            | Environment                              |
|----------------------|------------------------------------------|
| BantuanKu            | Local development and Jest E2E execution |
| Authentication       | Supabase testing project                 |
| Application database | Supabase testing PostgreSQL database     |
| External submission  | Deployed Supabase Edge Function          |
| JKM API              | Deployed Cloudflare Worker               |
| JKM database         | Remote Cloudflare D1                     |
| JKM administration   | Deployed JKM Mock Web                    |
| Mobile verification  | Expo Go                                  |

The deployed E2E environment uses the BantuanKu testing database rather than the production database.

The term production in the existing Jest configuration refers to deployed-service integration testing and does not 
indicate that production applicant data is used.

## Test Configuration

| File                                           | Purpose                                                     |
|------------------------------------------------|-------------------------------------------------------------|
| `jest.production-e2e.config.cjs`               | Dedicated Jest configuration for deployed E2E testing       |
| `sandbox/setupProductionE2EEnv.cjs`            | Environment loading, validation and execution safety guards |
| `.env.e2e.example`                             | Environment configuration template                          |
| `sandbox/.e2e.env`                             | Local E2E environment configuration                         |
| `sandbox/helpers/supabaseTestClient.ts`        | Supabase testing client                                     |
| `sandbox/fixtures/bweSubmissionFixtures.ts`    | BWE application declaration fixtures                        |
| `sandbox/tests/BWE/BWE.submission.e2e.test.ts` | Automated BWE submission lifecycle tests                    |

The local E2E environment file must not be committed to version control.

The environment configuration is isolated within the sandbox directory to separate testing credentials from the Expo 
application environment.

## Execution Safety

The E2E setup requires explicit authorization through the following environment variable:

```dotenv
ALLOW_PRODUCTION_E2E=false
```

The default value must remain false.

The environment setup validates the configured Supabase testing environment, expected service origins, required credentials
and dedicated test applicant identities.

Only enable the execution flag when intentionally performing deployed E2E testing.

Restore the flag to false immediately after testing.

The deployed E2E tests are excluded from the default Jest test suite.

## Dedicated Test Applicants

| Attribute                             | TEST01                 | TEST11                         |
|---------------------------------------|------------------------|--------------------------------|
| Applicant                             | Test Senior Low Income | Test BWE Special Consideration |
| Monthly personal income               | RM300                  | RM0                            |
| Monthly household income              | RM300                  | RM2,500                        |
| Household members excluding applicant | 0                      | 1                              |
| Income source                         | Pension                | Family support                 |
| Has children                          | No                     | No                             |
| Lives with family or caregiver        | No                     | Yes                            |
| Depends on family or caregiver        | No                     | Yes                            |
| Supporting household income           | Not applicable         | RM2,500                        |
| Supporting household size             | Not applicable         | 2                              |
| Resides in institution                | No                     | No                             |
| Special consideration requested       | No                     | Yes                            |
| Expected preliminary eligibility      | `potentially_eligible` | `manual_verification`          |

All applicant records are fictional and intended exclusively for testing.

## Automated Test Scenarios

### BWE-E2E-01 — Standard Application

The applicant satisfies the preliminary standard BWE eligibility conditions.

Expected result:

- Preliminary eligibility status is `potentially_eligible`.
- Application submission succeeds.
- External submission information is persisted.
- Repeated submission does not create a duplicate.
- Successfully submitted application data cannot be modified.

### BWE-E2E-02 — Special Consideration Application

The applicant has no children and depends on family support whose supporting household income exceeds the preliminary 
PGK references.

Expected result:

- Preliminary eligibility status is `manual_verification`.
- Application submission remains available.
- External submission information is persisted.
- Repeated submission does not create a duplicate.
- Successfully submitted application data cannot be modified.

## Automated Verification Coverage

Both automated scenarios verify:

1. Authentication using the dedicated test applicant.
2. Applicant profile and household readiness.
3. Application creation or retrieval.
4. Application draft persistence and retrieval.
5. Live preliminary eligibility assessment.
6. Preliminary eligibility assessment persistence.
7. Submission through the deployed JKM integration.
8. External application identifier and reference number validation.
9. Supabase external submission persistence.
10. Preservation of submitted draft and eligibility information.
11. Duplicate submission protection.
12. Post-submission application draft and eligibility assessment locking.

## Test Execution

After preparing the dedicated test applicants and validating the environment configuration, individual scenarios can be executed using:

```bash
npm run test:e2e:production -- -t "BWE-E2E-01"
```

```bash
npm run test:e2e:production -- -t "BWE-E2E-02"
```

These tests create and modify persistent records in the testing environment.

Do not blindly rerun successfully submitted scenarios using the same completed application records. 
Prepare an appropriate fresh test application or dedicated test fixture before repeating a completed submission lifecycle.

## Automated Test Results

**Execution Date:** 20261201

| Scenario   | Expected Eligibility   | Actual Eligibility     | Duration       | Result |
|------------|------------------------|------------------------|----------------|--------|
| BWE-E2E-01 | `potentially_eligible` | `potentially_eligible` | 35.908 seconds | Pass   |
| BWE-E2E-02 | `manual_verification`  | `manual_verification`  | 32.029 seconds | Pass   |

**Total:** 2 scenarios passed in separate targeted test executions.

### External Submission References

| Scenario   | JKM Reference Number      | Final Simulated Status |
|------------|---------------------------|------------------------|
| BWE-E2E-01 | JKM-BWE-2026-D4091664D21B | Approved               |
| BWE-E2E-02 | JKM-BWE-2026-E9D330F1F510 | Rejected               |

Both scenarios also verified successful retry following an earlier definitive external submission rejection.

## Webhook Status Synchronization

The JKM Mock Web administrative interface was used to perform external application status transitions.

Supabase application and external submission records were inspected after each transition.

| Scenario   | Previous Status                 | Updated Status                  | Result |
|------------|---------------------------------|---------------------------------|--------|
| BWE-E2E-01 | Submitted                       | Under Review                    | Pass   |
| BWE-E2E-01 | Under Review                    | Approved                        | Pass   |
| BWE-E2E-02 | Submitted                       | Under Review                    | Pass   |
| BWE-E2E-02 | Under Review                    | Additional Information Required | Pass   |
| BWE-E2E-02 | Additional Information Required | Under Review                    | Pass   |
| BWE-E2E-02 | Under Review                    | Rejected                        | Pass   |

All six tested transitions synchronized successfully.

The verification confirmed that:

- The external provider status matched the JKM administrative status.
- The submission state remained `submitted`.
- The internal application status remained `simulated_submitted`.
- Provider update and synchronization timestamps advanced.
- The original provider application identifier, reference number and submission timestamp remained unchanged.

## Remote Application Data Verification

Submitted BWE application information was reviewed using the deployed JKM Mock Web.

The verification covered program declarations, institutional residence information, household information, conditional null values and special consideration declaration text.

All inspected values matched the expected application data.

Final confirmation of the TEST11 supporting household monthly income and supporting household size remains outstanding in the recorded verification evidence.

## Mobile UI Smoke Testing

Manual mobile verification was conducted using the existing submitted test applications.

The verification covered:

- Applicant authentication.
- Submitted application visibility.
- External reference number display.
- The latest simulated application status display.
- Application details retrieval.
- Post-submission editing restrictions.

Both submitted applications displayed their expected final simulated statuses.

The mobile UI smoke test passed.

## Regression Testing

The final JKM Mock Web regression test execution was reported as successful.

BantuanKu regression commands were executed, but the explicit final TypeScript and Jest result summaries were not retained
in the recorded verification evidence.

The relocated E2E environment file and disabled execution flag were configured. Explicit verification of the relocated 
environment safety guard remains outstanding.

## Known Issues and Limitations

### Initial External Submission Rejection

Both BWE scenarios initially encountered an HTTP 400 response from the deployed JKM Mock API, resulting in a definitive 
failed submission state.

Safe payload validation diagnostics were added to the JKM Worker.

Following redeployment, both application submissions succeeded without manually resetting their application records.

The exact cause of the original rejection was not conclusively identified.

### Testing Scope

- Deployed E2E coverage focuses on the standard and special consideration BWE application pathways.
- Cancellation and other status transition combinations are covered by API-level testing rather than separate deployed BWE scenarios.
- Mobile verification focuses on submitted application display and status synchronization rather than repeating the complete
automated submission lifecycle.
- Supporting document authenticity is not verified.
- Actual government investigation, socioeconomic assessment and official approval are not performed.
- Production Supabase deployment and production-environment verification are outside this testing execution.

## Maintenance

Changes to JKM eligibility rules, application schemas, external submission handling or webhook synchronization should be 
accompanied by appropriate regression testing.

Existing successful test applications may be retained as fictional demonstration records.

The rule-based eligibility engine remains responsible for preliminary eligibility assessment. Future explanation features
must not independently override its eligibility outcomes.

**Last Updated:** 20261201
