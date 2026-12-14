import type { DocumentType } from "../../types/documents";

export const DOCUMENT_TYPES = [
  "identity_document",
  "birth_certificate",
  "marriage_certificate",
  "divorce_certificate",
  "spouse_death_certificate",
  "adoption_certificate",
  "income_proof",
  "income_declaration",
  "bank_account_proof",
  "utility_bill",
  "oku_registration",
  "medical_confirmation",
  "medical_recommendation",
  "medical_referral",
  "equipment_quotation",
  "medical_cost_document",
  "other",
] as const;

export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  identity_document: "auth.register.documents.identity.title",
  birth_certificate: "profile.documents.types.birthCertificate",
  marriage_certificate: "profile.documents.types.marriageCertificate",
  divorce_certificate: "profile.documents.types.divorceCertificate",
  spouse_death_certificate: "profile.documents.types.spouseDeathCertificate",
  adoption_certificate: "profile.documents.types.adoptionCertificate",
  income_proof: "auth.register.documents.income.title",
  income_declaration: "profile.documents.types.incomeDeclaration",
  bank_account_proof: "auth.register.documents.bank.title",
  utility_bill: "auth.register.documents.address.title",
  oku_registration: "profile.documents.types.okuRegistration",
  medical_confirmation: "profile.documents.types.medicalConfirmation",
  medical_recommendation: "profile.documents.types.medicalRecommendation",
  medical_referral: "profile.documents.types.medicalReferral",
  equipment_quotation: "profile.documents.types.equipmentQuotation",
  medical_cost_document: "profile.documents.types.medicalCostDocument",
  other: "profile.documents.types.other",
};

export const DOCUMENT_BUCKET = "user-documents";
export const MAXIMUM_DOCUMENT_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_DOCUMENT_MIME_TYPES = [
    "application/pdf",
    "image/jpeg",
    "image/png",
] as const;

export const DOCUMENT_PREVIEW_EXPIRY_SECONDS = 300;

export const ALLOWED_DOCUMENT_EXTENSIONS = [
  "pdf",
  "jpg",
  "jpeg",
  "png",
] as const;

export const DOCUMENT_TYPE_GROUPS: {
  titleKey: string;
  types: readonly DocumentType[];
}[] = [
  {
    titleKey: "profile.documents.categories.identityAndFamily",
    types: [
      "identity_document",
      "birth_certificate",
      "marriage_certificate",
      "divorce_certificate",
      "spouse_death_certificate",
      "adoption_certificate",
    ],
  },
  {
    titleKey: "profile.documents.categories.financial",
    types: [
      "income_proof",
      "income_declaration",
      "bank_account_proof",
    ],
  },
  {
    titleKey: "profile.documents.categories.residence",
    types: [
      "utility_bill",
    ],
  },
  {
    titleKey: "profile.documents.categories.medicalAndDisability",
    types: [
      "oku_registration",
      "medical_confirmation",
      "medical_recommendation",
      "medical_referral",
      "equipment_quotation",
      "medical_cost_document",
    ],
  },
  {
    titleKey: "profile.documents.categories.other",
    types: [
      "other",
    ],
  },
];
