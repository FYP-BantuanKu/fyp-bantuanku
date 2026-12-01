# Bantuan Warga Emas (BWE)

## Overview
**Category:** Elderly Assistance  
**Agency:** JKM  
**Program Status:** Active

## Eligibility Criteria
- Malaysian citizen and residing in Malaysia
- Aged 60 years and above
- Household income does not exceed the current Hardcore Poor Household Average Poverty Line (PGK-Pendapatan Garis Kemiskinan)
or the current Hardcore
Poor Per-Capita Average PGK
- Not residing in a JKM-operated institution or a day/residential care center that receives a ration grant and provides 
facilities or services free of charge

### Elderly Persons Without Children
An elderly person without children may still be considered for BWE when living with or depending on other family members 
or caregiver whose income exceeds the applicable PGK threshold

### Age Calculation
The applicant's age is calculated based on the year of birth

## Benefits
**Assistance Amount:** RM600/month per recipient

## Required Documents
- Copy of the applicant's MyKad
- Copies of MyKad / MyKid for family members living with the applicant
- Employer income statement / income declaration
- For self-employed applicants, an income declaration verified by an authorized community representative; or verification
through a Commissioner for Oaths
- Copy of a utility bill such as water, electricity or telephone bill for address verification
- Copy of the latest bank statement or current bank-account verification
- Other relevant supporting docs where required

## Application Procedures
### Online Application
1. Register an application through eBantuanJKM
2. Provide the required application information
3. Provide the applicable supporting docs to the relevant JKM office
4. The registered application undergoes investigation and means-tested assessment by JKM to determine eligibility

### Physical Application
1. Complete the JKM financial assistance application form
2. Prepare the applicable supporting docs
3. Submit the application to the relevant Pejabat Kebajikan Masyarakat Daerah / Jajahan / Bahagian / Cawangan
4. The registered application undergoes investigation and means-tested assessment by JKM to determine eligibility

**Application Method:** Online through eBantuanJKM or physical submission at district JKM offices  
**Official Application Platform:** https://ebantuanjkm.jkm.gov.my/spbk/login.jsp

## Application Period / Deadline
**Application Period:**  No specific annual application period identified in the official BWE sources reviewed  
**Deadline:**  No fixed application deadline identified  
**Notes:** BWE is administered as a monthly JKM financial assistance scheme. Applicants should refer to JKM or eBantuanJKM
for the latest application information and requirements

## Required BantuanKu Profile Information
### Personal Information
- Full name
- MyKad number
- Age / DOB
- Citizenship

### Contact Information
- Mobile phone number

### Residence Information
- Residential address
- Postcode
- City
- State
- Country of residence

### Household Information
- Household members
- Number of household members
- Relationship of household members to the applicant
- Whether the applicant has children
- Living arrangement
- Whether the applicant lives with family members or a caregiver

### Financial Information
- Applicant income
- Household income
- Household size
- Income source / employment status

### Care / Institution Information
- Whether the applicant currently resides in a JKM-operated institution
- Whether the applicant resides in a day or residential care center
- Whether the care center provides facilities or services free of charge
- Whether the care center receives the applicable government ration grant

## BWE-Specific Application Information
Where applicable:
- Bank account information
- Income declaration details
- Caregiver information
- Details of current living arrangements
- Additional information requested by JKM during application

## Machine-Evaluable Rules
### BWE-001 - Standard Eligibility
**Conditions**
- Applicant is a Malaysian citizen
- Applicant resides in Malaysia
- Applicant is aged 60 years or above
- Applicant satisfies at least one of the applicable income conditions:
  - Household income does not exceed the current Hardcore Poor Household PGK; OR
  - Per-capita household income does not exceed the current Hardcore Poor Per-Capita PGK
- Applicant does not reside in:
  - A JKM-operated institution; OR
  - A day/residential care center receiving the applicable government grant and providing facilities or services free of 
charge  
**Expected Result:** Preliminary match – BWE

### BWE-002 - Elderly Without Children Special Consideration
**Conditions**
- Applicant is a Malaysian citizen
- Applicant resides in Malaysia
- Applicant is aged 60 years or above
- Applicant has no children
- Applicant lives with or depends on another family member or caregiver
- The family member's or caregiver's income exceeds the applicable Hardcore Poor PGK threshold
- Applicant does not reside in an excluded institution or care center as defined in BWE-001  
**Expected Result:** Further assessment required

### BWE-003 - No Preliminary Match
**Conditions**
- Applicant does not satisfy BWE-001 and does not meet the special consideration conditions under BWE-002  
**Expected Result:** Does not meet the published preliminary BWE criteria based on the information provided

### Current PGK Reference
Beginning 1 January 2026, JKM uses the PGK 2024 values as one of the conditions in determining eligibility for its 
financial assistance programs

For BantuanKu's 2026 preliminary eligibility assessment:
- Household PGK reference: RM1,236 per month
- Per-capita PGK reference: RM348 per month

The official BWE eligibility criteria require household income not to exceed the current applicable Household PGK or 
Per-Capita PGK threshold

These values are used by BantuanKu for preliminary rule-based assessment only
Final eligibility remains subject to JKM's investigation and assessment

### Supporting Household PGK Assessment
For the BWE-002 special consideration pathway, BantuanKu applies the existing 2024 household and per-capita PGK references
to the supporting family or caregiver's household.

The supporting household is considered to exceed the preliminary PGK references when both conditions are satisfied:

- Monthly household income exceeds RM1,236; AND
- Monthly per-capita household income exceeds RM348.

Supporting household per-capita income is calculated by dividing the declared monthly household income by the corresponding
household size.

Missing or invalid information is handled using three-valued eligibility logic and is not automatically interpreted as zero income.

This calculation represents a BantuanKu preliminary assessment modeling assumption rather than a confirmed official JKM
calculation method for supporting households.

A successful BWE-002 match requires further assessment and manual verification by JKM and does not establish final eligibility.

## BantuanKu Implementation
### Eligibility Assessment

BantuanKu evaluates BWE using the rule-based forward chaining eligibility engine and the eligibility criteria retrieved from the JKM Mock API.

The implemented BWE criteria use version 2 and contain three machine-evaluable rules: BWE-001, BWE-002 and BWE-003.

The supported preliminary eligibility outcomes are:

- `potentially_eligible`
- `potentially_ineligible`
- `insufficient_information`
- `manual_verification`

Missing, invalid or conflicting information is not automatically interpreted as a negative answer or zero income.

A successful special consideration match requires manual verification and does not represent confirmed eligibility.

### BWE Application Declarations
The simulated BWE application includes the following program-specific fields:

| Field                            | Requirement                                                                                |
|----------------------------------|--------------------------------------------------------------------------------------------|
| `hasChildren`                    | Required                                                                                   |
| `livesWithFamilyOrCaregiver`     | Required when the applicant has no children                                                |
| `dependsOnFamilyOrCaregiver`     | Required when the applicant has no children                                                |
| `familyOrCaregiverMonthlyIncome` | Required when an applicant without children lives with or depends on family or a caregiver |
| `familyOrCaregiverHouseholdSize` | Required when supporting household income is applicable                                    |
| `isInInstitution`                | Required                                                                                   |
| `institutionType`                | Required when the applicant resides in an institution                                      |
| `careCentreReceivesRationGrant`  | Required for day or residential care centres                                               |
| `careCentreProvidesFreeServices` | Required for day or residential care centres                                               |
| `incomeDeclarationDetails`       | Optional                                                                                   |
| `specialConsiderationRequested`  | Required                                                                                   |
| `specialConsiderationReason`     | Required when special consideration is requested                                           |

Non-applicable conditional fields are represented as null in the submitted application data.

Combined family or caregiver declarations are not automatically interpreted as confirmation of individual family or caregiver arrangements.

### Application Workflow
1. Retrieve the authenticated applicant's profile and relevant household information.
2. Prefill applicable BWE declarations using available profile information and eligibility questionnaire answers.
3. Allow the applicant to review, complete and save the application draft.
4. Validate the required profile information and conditional BWE declarations.
5. Perform a preliminary eligibility assessment using the current application declarations.
6. Persist the preliminary eligibility assessment.
7. Submit the validated application through the Supabase Edge Function to the JKM Mock API.
8. Persist the external application identifier, reference number and submission information.
9. Prevent duplicate submissions and further modification of successfully submitted application data.
10. Synchronize subsequent simulated JKM application status changes through webhook notifications.

Applicants requiring manual verification are permitted to submit their applications when the required application information is complete.

### External Application Integration
The JKM Mock API validates and stores the submitted application data in Cloudflare D1.

The JKM Mock Web administrative interface supports application review and simulated status management.

Supported external application statuses include:

- Submitted
- Under Review
- Additional Information Required
- Approved
- Rejected
- Cancelled

These statuses represent fictional administrative workflow outcomes and do not constitute official JKM decisions.

### Implementation Verification
The standard BWE and special consideration application scenarios have passed deployed end-to-end submission testing.

The verification includes application draft persistence, preliminary eligibility assessment, external submission, duplicate protection, post-submission locking and webhook status synchronization.

Detailed testing procedures and results are documented in [JKM Deployed End-to-End Testing](../testing/jkm-e2e-testing.md).

**Implementation Review Date:** 20261201

## External-Verification Requirements
| Verification                     | Official Source / Authority               | BantuanKu Implementation                                              |
|----------------------------------|-------------------------------------------|-----------------------------------------------------------------------|
| Applicant identity               | JPN / MyKad                               | Mock verification                                                     |
| Malaysian citizenship            | Government record                         | Mock verification                                                     |
| Household member identity        | JPN / MyKad / MyKid                       | Mock verification                                                     |
| Household income                 | Income documents / JKM assessment         | User-provided information + mock verification                         |
| Residential address              | Utility bill / supporting documents       | User-provided information + document upload                           |
| Living arrangement               | Applicant information / JKM investigation | User-provided information                                             |
| Institution / care-centre status | JKM / relevant care centre                | Mock verification                                                     |
| Supporting document authenticity | Relevant authority                        | Not verified                                                          |
| Socioeconomic circumstances      | JKM investigation and assessment          | Not simulated                                                         |
| Final approval                   | JKM                                       | Simulated administrative status only; official approval not performed |

Mock verification uses fictional test records to simulate selected external verification processes for development, demonstration and testing.

The JKM Mock Web supports simulated administrative application status changes, including approval and rejection. 
Actual JKM investigation, socioeconomic assessment, supporting document authentication and official government approval 
remain outside the BantuanKu simulation.

## Links / Sources
1. https://www.malaysia.gov.my/en/personas/keluarga-berpendapatan-rendah/mendapatkan-bantuan-asas/bantuan-warga-emas-bwe
2. https://www.jkm.gov.my/main/article/bantuan-bulanan
3. https://ebantuanjkm.jkm.gov.my/spbk/Awam/BorangPermohonan_Panduan.jsp
4. https://ebantuanjkm.jkm.gov.my/spbk/login.jsp
5. https://www.jkm.gov.my/jkm/uploads/files/Bahagian%20Kawalan%20Standard/Prosedur%20Perkhidmatan%20Bantuan%20Kewangan%20.pdf
6. https://www.dosm.gov.my/portal-main/release-content/poverty-in-malaysia-2024
7. https://www.parlimen.gov.my/files/hindex/pdf/DR-21012026.pdf

**Last Reviewed:** 20260914
