/**
 * Pages of the admin console, for links from outside it: ops alerts and emails link here, and the web
 * app has a page at each path (a test checks), so a renamed page can't leave alerts pointing nowhere.
 */
export const ADMIN_PAGES = {
  overview: "/app/admin",
  live: "/app/admin/live",
  forms: "/app/admin/forms",
  lists: "/app/admin/lists",
  form: "/app/admin/form",
  users: "/app/admin/users",
  user: "/app/admin/user",
  blocks: "/app/admin/blocks",
  reports: "/app/admin/reports",
  errors: "/app/admin/errors",
} as const;

/** One form's page in the console. */
export const adminFormPath = (id: string) => `${ADMIN_PAGES.form}?id=${encodeURIComponent(id)}`;

/** The Live page's new no-account forms from the last hour: where to look when new endpoints surge. */
export const ADMIN_NEW_FORMS_LAST_HOUR = `${ADMIN_PAGES.live}?view=forms&window=1h&account=no`;
