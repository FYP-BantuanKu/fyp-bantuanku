import type { NavigatorScreenParams } from "@react-navigation/native";
import type { SupportedProgramCode } from "../services/eligibility/eligibility";
import type { EligibilityProgramCode } from "./eligibilityQuestions";
import type { JkmProgramCode } from "./applications";

export type MainTabParamList = {
  Home: NavigatorScreenParams<HomeStackParamList> | undefined;
  Programs: NavigatorScreenParams<ProgramsStackParamList> | undefined;
  Applications: NavigatorScreenParams<ApplicationsStackParamList> | undefined;
  Profile: NavigatorScreenParams<ProfileStackParamList> | undefined;
};

export type RootStackParamList = {
  MainTabs: undefined;
};

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
  ResetPassword: undefined;
};

export type HomeStackParamList = {
  HomeScreen: undefined;
  SavedPrograms: undefined;
  Reminders: undefined;
};

export type ProgramsStackParamList = {
  ProgramsScreen: {
    autoAssess?: boolean;
  } | undefined;

  ProgramDetails: {
    programCode: SupportedProgramCode;
    refreshEligibility?: boolean;
  };

  EligibilityQuestionnaire: {
    programCode: EligibilityProgramCode;
  };

  StrApplication: {
    applicationId?: string;
  } | undefined;

  JkmApplication: {
    programCode: JkmProgramCode;
    applicationId?: string;
  };
};

export type ApplicationsStackParamList = {
  ApplicationsScreen: undefined;

  StrApplication: {
    applicationId?: string;
  } | undefined;

  JkmApplication: {
    programCode: JkmProgramCode;
    applicationId?: string;
  };
};

export type ProfileStackParamList = {
  ProfileOverview: undefined;
  PersonalInformation: undefined;
  Household: undefined;
  HouseholdMember: {
    memberId: string;
  };
  EditHouseholdMember: {
    memberId: string;
  };
  AddHouseholdMember: undefined;
  ResidentialAddress: undefined;
  SavedPrograms: undefined;
  Reminders: undefined;
  SupportingDocuments: undefined;
};
