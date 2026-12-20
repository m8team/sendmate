/** Pure helpers for a list's page: the copyable sign-up form, the public count, and a sign-up's extra fields. */
import { escapeHtml } from '../settings/settingsHelpers';

/** The smallest sign-up form for a list, to paste into a page. `button` is the button's text. */
export const signUpSnippet = (endpoint: string, button: string) =>
  `<form action="${endpoint}" method="POST"><input type="email" name="email" required> <button>${escapeHtml(button)}</button></form>`;

/** Where a page can read how many people are on the list, as JSON. */
export const countUrl = (endpoint: string) => `${endpoint}/count`;

/** A sign-up's other fields on one line: "company: Acme · role: CTO". */
export const fieldsLine = (fields: [string, string][]) => fields.map(([name, value]) => `${name}: ${value}`).join(' · ');
