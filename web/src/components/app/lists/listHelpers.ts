/** Pure helpers for lists: the Lists page's count line, and a list page's copyable sign-up form, public count and a sign-up's extra fields. */
import { escapeHtml, formatCount } from '../settings/settingsHelpers';
import type { Form } from '../../../lib/api/types';
import { t } from '../../../i18n';

/** "3 lists · 1,204 people", under the Lists page heading. */
export function listsSubtitle(lists: Pick<Form, 'subscriberCount'>[]) {
  const people = lists.reduce((sum, l) => sum + l.subscriberCount, 0);
  return t.lists.rack.count({ n: lists.length, people, count: formatCount(people) });
}

/** The smallest sign-up form for a list, to paste into a page. `button` is the button's text. */
export const signUpSnippet = (endpoint: string, button: string) =>
  `<form action="${endpoint}" method="POST"><input type="email" name="email" required> <button>${escapeHtml(button)}</button></form>`;

/** Where a page can read how many people are on the list, as JSON. */
export const countUrl = (endpoint: string) => `${endpoint}/count`;

/** A sign-up's other fields on one line: "company: Acme · role: CTO". */
export const fieldsLine = (fields: [string, string][]) => fields.map(([name, value]) => `${name}: ${value}`).join(' · ');
