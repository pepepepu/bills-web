export const ONBOARDING_KEY = "bills_onboarding_seen";

export const hasSeenOnboarding = () => {
  try {
    return localStorage.getItem(ONBOARDING_KEY) === "1";
  } catch {
    return true;
  }
};

export const markOnboardingSeen = () => {
  try {
    localStorage.setItem(ONBOARDING_KEY, "1");
  } catch {
    return;
  }
};
