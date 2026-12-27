/**
 * Fills the rail's two pigeonhole groups (RailPigeonholes.astro) from one API call: the forms under Forms,
 * each with an unread badge, and the lists under Lists, each with how many people are on it. Kept in step
 * with `sendm8:forms-changed` and `sendm8:unread-changed`. The rail survives client-side navigation, so
 * `syncActive()` moves the open form or list along with the URL.
 */
import type { FormDto, FormKind } from '@sendm8/shared';
import { friendlyError } from '../../../lib/api/errors';
import { formIdFromPath, formPath } from '../../../lib/api/session';
import { DATA_REFRESHED, FORMS_CHANGED, UNREAD_CHANGED, invalidate, loadForms, prefetchForm, unreadFor } from '../../../lib/api/store';
import { formStatusTag } from '../inbox/formStatus';
import { formatCount } from '../settings/settingsHelpers';
import { t } from '../../../i18n';
import { railGroups, unreadBadge } from './railFormat';

interface Group {
  kind: FormKind;
  holes: HTMLUListElement;
  tpl: HTMLTemplateElement;
}

export function mountPigeonholes() {
  const groups: Group[] = (['form', 'list'] as const).map((kind) => ({
    kind,
    holes: document.querySelector<HTMLUListElement>(`[data-holes="${kind}"]`)!,
    tpl: document.querySelector<HTMLTemplateElement>(`[data-hole-tpl="${kind}"]`)!,
  }));
  /** Unread badges, by form id. Lists have none: nothing on a list is waiting to be read. */
  const counts = new Map<string, HTMLElement>();

  function setCount(formId: string, count: number, more = false) {
    const el = counts.get(formId);
    if (!el) return;
    const badge = unreadBadge(count, more);
    el.hidden = badge.hidden;
    el.textContent = badge.text;
    el.setAttribute('aria-label', badge.label);
  }

  /**
   * The form or list you're in shows its pages underneath (a form's Inbox and Settings, a list's People
   * and Settings), with the current one marked.
   */
  function setOpen(li: HTMLLIElement, open: boolean) {
    const a = li.querySelector<HTMLAnchorElement>('.hole')!;
    const pages = li.querySelector<HTMLElement>('.hole-pages')!;
    const main = pages.querySelector<HTMLAnchorElement>('[data-hole-main]')!;
    const settings = pages.querySelector<HTMLAnchorElement>('[data-hole-settings]')!;
    a.classList.toggle('is-open', open);
    pages.hidden = !open;
    main.removeAttribute('aria-current');
    settings.removeAttribute('aria-current');
    if (!open) return;
    const home = formPath({ id: li.dataset.hole!, kind: li.dataset.kind as FormKind });
    main.href = home;
    settings.href = `${home}/settings`;
    (location.pathname.replace(/\/$/, '').endsWith('/settings') ? settings : main).setAttribute('aria-current', 'page');
  }

  /** After a client-side navigation: open the form or list in the new URL (if any) and close the rest. */
  function syncActive() {
    const active = formIdFromPath(location.pathname);
    for (const { holes } of groups) holes.querySelectorAll<HTMLLIElement>('[data-hole]').forEach((li) => setOpen(li, li.dataset.hole === active));
  }

  function renderGroup({ kind, holes, tpl }: Group, items: FormDto[]) {
    holes.querySelectorAll('[data-hole-skel], [data-hole]').forEach((el) => el.remove());
    holes.querySelector<HTMLElement>('[data-holes-error]')!.hidden = true;
    holes.querySelector<HTMLElement>('[data-holes-empty]')!.hidden = items.length > 0;
    // Two with the same name get the end of their id, so they can be told apart.
    const seen = new Map<string, number>();
    for (const f of items) seen.set(f.name, (seen.get(f.name) ?? 0) + 1);
    const frag = document.createDocumentFragment();
    for (const f of items) {
      const li = tpl.content.firstElementChild!.cloneNode(true) as HTMLLIElement;
      li.dataset.hole = f.id;
      li.dataset.kind = kind;
      li.querySelector<HTMLAnchorElement>('a')!.href = formPath(f);
      const dot = li.querySelector<HTMLElement>('.hole-dot')!;
      dot.classList.add(`s-${f.status}`);
      const name = li.querySelector<HTMLElement>('.hole-name')!;
      name.textContent = f.name;
      name.title = f.name;
      // The dot's colour isn't the only sign: its status is a tooltip, and read out after the name.
      if (f.status !== 'active') {
        const status = formStatusTag(f.status).text;
        dot.title = status;
        const sr = li.querySelector<HTMLElement>('[data-hole-status]')!;
        sr.textContent = `, ${status}`;
        sr.hidden = false;
      }
      if ((seen.get(f.name) ?? 0) > 1) {
        const sub = li.querySelector<HTMLElement>('.hole-sub')!;
        sub.textContent = f.id.slice(-4);
        sub.hidden = false;
      }
      if (kind === 'list') {
        const n = f.subscriberCount ?? 0;
        const label = t.lists.page.count({ n, count: formatCount(n) });
        const people = li.querySelector<HTMLElement>('[data-hole-people]')!;
        people.textContent = formatCount(n);
        people.title = label;
        li.querySelector('[data-hole-people-label]')!.textContent = `, ${label}`;
      } else {
        counts.set(f.id, li.querySelector<HTMLElement>('.hole-count')!);
      }
      frag.appendChild(li);
    }
    holes.prepend(frag);
    holes.removeAttribute('aria-busy');
  }

  function render(all: FormDto[]) {
    counts.clear();
    const split = railGroups(all);
    for (const g of groups) renderGroup(g, g.kind === 'list' ? split.lists : split.forms);
    syncActive();
  }

  async function loadUnread(forms: FormDto[]) {
    const queue = [...forms];
    const worker = async () => {
      for (let f = queue.shift(); f; f = queue.shift()) {
        try {
          const u = await unreadFor(f);
          setCount(f.id, u.count, u.more);
        } catch {
          /* counts are a nicety; the inbox still works */
        }
      }
    };
    await Promise.all([worker(), worker(), worker()]);
  }

  async function refresh() {
    try {
      const all = await loadForms();
      render(all);
      loadUnread(railGroups(all).forms);
    } catch (err) {
      // One request fills both groups, so both say it failed, each with its own Try again.
      for (const { holes } of groups) {
        holes.querySelectorAll('[data-hole-skel]').forEach((el) => el.remove());
        holes.removeAttribute('aria-busy');
        const box = holes.querySelector<HTMLElement>('[data-holes-error]')!;
        box.hidden = false;
        box.title = friendlyError(err);
      }
    }
  }

  document.querySelectorAll('[data-holes-retry]').forEach((button) =>
    button.addEventListener('click', () => {
      invalidate('forms');
      refresh();
    }),
  );
  window.addEventListener(FORMS_CHANGED, () => refresh());
  window.addEventListener(DATA_REFRESHED, (e) => {
    if ((e as CustomEvent<{ key: string }>).detail.key === 'forms') refresh();
  });
  // Start loading a form's inbox while the pointer is on its link, so the click lands on data.
  groups[0]!.holes.addEventListener('pointerover', (e) => {
    const li = (e.target as HTMLElement).closest<HTMLLIElement>('[data-hole]');
    if (li?.dataset.hole) prefetchForm(li.dataset.hole);
  });
  window.addEventListener(UNREAD_CHANGED, (e) => {
    const { formId, count, more } = (e as CustomEvent<{ formId: string; count: number; more: boolean }>).detail;
    setCount(formId, count, more);
  });

  return { refresh, syncActive };
}
