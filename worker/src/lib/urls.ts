/** Links that appear in emails. Dashboard routes get finalised when web/ is wired up (M7). */
export const urls = {
  submission: (appUrl: string, formId: string, submissionId: string) => `${appUrl}/app/forms/${formId}?submission=${submissionId}`,
  spamFolder: (appUrl: string, formId: string) => `${appUrl}/app/forms/${formId}?folder=spam`,
  formNotifications: (appUrl: string, formId: string) => `${appUrl}/app/forms/${formId}/settings#notifications`,
  emailSettings: (appUrl: string) => `${appUrl}/app/settings/email`,
  verifyEmail: (appUrl: string, token: string) => `${appUrl}/verify/${token}`,
  confirmForm: (appUrl: string, token: string) => `${appUrl}/confirm/${token}`,
  signIn: (appUrl: string) => `${appUrl}/app/sign-in`,
  /** The "Report abuse" link at the foot of a notification, in the email's language: it lands on a page for the form's own owner first. */
  report: (appUrl: string, formId: string, locale?: string) => `${appUrl}/report?form=${formId}&from=notification${locale ? `&lang=${locale}` : ""}`,
};
