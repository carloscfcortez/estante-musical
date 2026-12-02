/** Firebase error code -> key under "errors." in i18n (null = the person cancelled, show nothing). Same as web/src/lib/firebase-errors.ts. */
export function firebaseErrorCode(code: string): string | null {
  switch (code) {
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
    case "auth/user-cancelled":
      return null;
    case "auth/invalid-credential":
    case "auth/invalid-login-credentials":
    case "auth/user-not-found":
    case "auth/wrong-password":
      return "wrongCredentials";
    case "auth/email-already-in-use": return "emailTakenPassword";
    case "auth/account-exists-with-different-credential": return "accountExistsOtherProvider";
    case "auth/invalid-email": return "emailInvalid";
    case "auth/weak-password": return "passwordTooShort";
    case "auth/too-many-requests": return "tooManyAttempts";
    case "auth/network-request-failed": return "loginFailed";
    case "auth/configuration-not-found":
    case "auth/operation-not-allowed":
    case "auth/invalid-api-key":
    case "auth/api-key-not-valid.-please-pass-a-valid-api-key.":
      return "authNotConfigured";
    default: return "loginFailed";
  }
}
