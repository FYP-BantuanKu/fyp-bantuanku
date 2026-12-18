<div align="center">
  <img src="./assets/bantuanku-logo.png" alt="BantuanKu" width="320" />

<h3>Government Aid Recommendation and Application Assistance System</h3>

  <p>
    Improving government aid accessibility through personalized
    eligibility assessment and guided application assistance.
  </p>

  <img src="https://img.shields.io/badge/Version-1.0.0-blue" alt="Version" />
  <img src="https://img.shields.io/badge/Platform-Android%20%7C%20iOS-lightgrey" alt="Platform" />
  <img src="https://img.shields.io/badge/SDG-9-orange" alt="SDG 9" />
  <img src="https://img.shields.io/badge/Project-Final%20Year%20Project-navy" alt="Final Year Project" />

  <br /><br />

  <a href="https://github.com/FYP-BantuanKu/fyp-bantuanku/releases/tag/v1.0.0">
    <img src="https://img.shields.io/badge/Download-Android%20APK-3DDC84?style=for-the-badge&logo=android&logoColor=white"
         alt="Download BantuanKu APK" />
  </a>
</div>

---

## Project Overview

BantuanKu is a mobile-based government aid recommendation and application
assistance system developed as a Final Year Project (FYP) at Asia Pacific
University of Technology & Innovation (APU).

The system aims to improve government aid discovery and accessibility,
particularly for elderly individuals within the B40 community in Kuala Lumpur.
It centralizes selected government assistance information, provides personalized
preliminary eligibility assessments and assists users throughout the application
process.

BantuanKu integrates with independently developed STR and JKM mock portals
through RESTful APIs to demonstrate government aid application submission
and status tracking.

## Application Preview

<div align="center">
  <img src="./docs/images/screenshots/bantuanku-home.png"
       alt="BantuanKu Home Screen" width="30%" />
  <img src="./docs/images/screenshots/bantuanku-aid-programs.png"
       alt="Government Aid Programs" width="30%" />
  <img src="./docs/images/screenshots/bantuanku-application-submission.png"
       alt="Application Submission Confirmation" width="30%" />
  <br />
  <sub>Home · Aid Discovery · Application Submission</sub>
</div>

## Key Features

- User authentication and multi-step account registration
- Personal and household information management
- Government aid program discovery
- Personalized aid recommendations
- Rule-based forward chaining eligibility assessment
- Program-specific eligibility questionnaires
- AI-generated eligibility explanations using Google Gemini
- Supporting document management
- Guided application preparation and submission
- Application status tracking and synchronization
- Saved aid programs and personalized reminders
- Multilingual support in English, Bahasa Melayu and Mandarin

## Supported Aid Programs

| Code | Assistance Program                                         |
|------|------------------------------------------------------------|
| STR  | Sumbangan Tunai Rahmah                                     |
| BA   | Bantuan Am Persekutuan                                     |
| BAT  | Bantuan Alat Sokong / Alat Tiruan                          |
| BPT  | Bantuan Penjagaan OKU Terlantar / Pesakit Kronik Terlantar |
| BWE  | Bantuan Warga Emas                                         |

All eligibility assessments provided by BantuanKu are preliminary.
Final eligibility and approval remain the responsibility of the relevant
government agencies.

## Technology Stack

| Category               | Technology                              |
|------------------------|-----------------------------------------|
| Mobile Application     | React Native, Expo                      |
| Programming Language   | TypeScript                              |
| User Interface         | NativeWind, Tailwind CSS                |
| Backend                | Supabase                                |
| Database               | PostgreSQL                              |
| Authentication         | Supabase Auth                           |
| File Storage           | Supabase Storage                        |
| Server-side Processing | Supabase Edge Functions                 |
| Eligibility Assessment | Rule-Based Forward Chaining             |
| AI Explanation         | Google Gemini API                       |
| Mock Portals           | Cloudflare Workers, Hono, Cloudflare D1 |
| API Integration        | RESTful APIs                            |
| Localization           | i18next                                 |
| Automated Testing      | Jest                                    |
| Version Control        | Git, GitHub                             |

## Development Setup

### Prerequisites

- Node.js and npm
- Git
- Expo development environment
- Android Studio for Android development
- Xcode for iOS development on macOS
- A configured Supabase project
- Configured STR and JKM mock portal services

### Installation

Clone the repository:

```bash
git clone https://github.com/FYP-BantuanKu/fyp-bantuanku.git
cd fyp-bantuanku
```

Install the project dependencies:

```bash
npm install
```

Create a local environment configuration file:

```bash
cp .env.example .env
```

Populate the required environment variables before running the application.

### Running the Application

Start the Expo development server:

```bash
npm run dev
```

To create and run a native development build on Android:

```bash
npm run android
```

To create and run a native development build on iOS:

```bash
npm run ios
```

## Environment Configuration

The following environment variables are required by the mobile application:

| Environment Variable           | Description                     |
|--------------------------------|---------------------------------|
| `EXPO_PUBLIC_SUPABASE_URL`     | Supabase project URL            |
| `EXPO_PUBLIC_SUPABASE_KEY`     | Supabase publishable client key |
| `EXPO_PUBLIC_JKM_API_BASE_URL` | JKM mock portal API base URL    |
| `EXPO_PUBLIC_STR_API_BASE_URL` | STR mock portal API base URL    |

An environment configuration template is provided in
[`.env.example`](./.env.example).

Additional server-side configuration, including external API credentials,
webhook secrets and AI service credentials, must be configured within the
corresponding backend environments.

Sensitive credentials and private API keys must not be included in
client-side environment variables or committed to version control.

## Testing

The project includes automated tests covering application functionality,
eligibility assessment logic, database integration and API integration.

Run standard automated tests:

```bash
npm test
```

Run TypeScript type checking:

```bash
npm run typecheck
```

Run tests with coverage reporting:

```bash
npm run test:ci
```

Integration and end-to-end tests require the corresponding test environment
configuration and accessible backend services.

## Android Application Distribution

A standalone Android installation package (APK) has been prepared
for academic evaluation and demonstration purposes.

**Latest Release:** v1.0.0

[Download BantuanKu for Android](https://github.com/FYP-BantuanKu/fyp-bantuanku/releases/tag/v1.0.0)

### System Requirements

| Requirement         | Specification                |
|---------------------|------------------------------|
| Operating System    | Android 10 (API 29) or later |
| Connectivity        | Wi-Fi or mobile data         |
| Distribution        | Standalone APK               |
| Backend Environment | Hosted testing environment   |

### Installation Instructions

1. Visit the GitHub release page using an Android device.
2. Download `BantuanKu-v1.0.0.apk` from the release assets.
3. Open the downloaded APK file.
4. Allow installation from the selected source if prompted.
5. Complete the installation and launch BantuanKu.
6. Register an account using fictional applicant information.

The distributed application is preconfigured with the hosted testing
environment. No local development tools, Expo development server,
or additional environment configuration are required.

The Android build has been installed and smoke-tested using an
Android emulator running Android 10 (API 29).

Application functionality remains dependent on the availability of
Supabase, the STR and JKM mock portals, and external AI services.
Service interruptions, usage limits or inactive hosted environments
may temporarily affect certain features.

The iOS application remains available through the development
environment. A standalone iOS installation package is not currently
provided.

## Academic Submission Note

The complete project consists of the BantuanKu mobile application,
STR Mock Portal and JKM Mock Portal.

All three project repositories are maintained under the
[FYP-BantuanKu GitHub Organization](https://github.com/FYP-BantuanKu).

Due to the combined source code size and limitations of the academic
submission platform, the GitHub organization link containing all three
repositories has been provided in a separate text file as part of the
Final Year Project submission.

Private environment configuration files, sensitive credentials, generated
dependencies and other locally ignored files have intentionally been
excluded from the repositories.

As a result, additional environment configuration, database initialization
and external service setup may be required when running the system in a
new development environment. Certain features may not function without
the corresponding backend services and configurations.

## Project Poster

<details>
  <summary>View Final Year Project Poster</summary>
  <br />
  <div align="center">
    <img src="./docs/images/screenshots/bantuanku-poster.png"
         alt="BantuanKu Final Year Project Poster"
         width="800" />
  </div>
</details>

[View full-size poster](./docs/images/screenshots/bantuanku-poster.png)

## Disclaimer

BantuanKu is developed for academic research, evaluation and demonstration
purposes only. It is not affiliated with or endorsed by any Malaysian
government agency.

The STR and JKM mock portals are simulated systems. Applications submitted
through BantuanKu are not transmitted to actual government agencies and
do not constitute official government aid applications.

Fictional personal information and sample supporting documents should be
used when evaluating the system.

## Author

**Hew Pik Rou (TP071195)**

Bachelor of Science (Hons) in Software Engineering  
Asia Pacific University of Technology & Innovation (APU)

**Supervisor:** Ms. Mary Ting  
**Second Marker:** Ms. Salasiah binti Sulaiman

**Final Year Project Title:**

Improving Government Aid Discovery and Application Through a Mobile-Based
Eligibility Recommendation and Application Assistance System for B40
Elderly Communities in Kuala Lumpur

---

<div align="center">
  <sub>BantuanKu · Final Year Project · 2026</sub>
</div>
