/**
 * Fills the rail's form list (RailPigeonholes.astro) from the API: one link per form (or list),
 * each form with an unread badge, kept in step with `sendm8:forms-changed` and `sendm8:unread-changed`.
 * The rail survives client-side navigation, so `syncActive()` moves the open form along with the URL.
 */
import type { FormDto } from '@sendm8/shared';
import { friendlyError } from '../../../lib/api/errors';
import { formIdFromPath, formPath } from '../../../lib/api/session';
import { DATA_REFRESHED, FORMS_CHANGED, UNREAD_CHANGED, invalidate, loadForms, prefetchForm, unreadFor } from '../../../lib/api/store';
import { unreadBadge } from './railFormat';

export function mountPigeonholes() {
  const holes = document.querySelector<HTMLUListElement>('[data-holes]')!;
  const tpl = document.querySelector<HTMLTemplateElement>('[data-hole-tpl]')!;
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
   * The form you're in shows its Inbox and Settings underneath, with the current one marked.
   * A list has no inbox: its page links to its settings.
   */
  function setOpen(li: HTMLLIElement, open: boolean) {
    const id = li.dataset.hole!;
    const a = li.querySelector<HTMLAnchorElement>('.hole')!;
    const pages = li.querySelector<HTMLElement>('.hole-pages')!;
    const inbox = pages.querySelector<HTMLAnchorElement>('[data-hole-inbox]')!;
    const settings = pages.querySelector<HTMLAnchorElement>('[data-hole-settings]')!;
    a.classList.toggle('is-open', open);
    pages.hidden = !open || li.dataset.kind === 'list';
    inbox.removeAttribute('aria-current');
    settings.removeAttribute('aria-current');
    if (!open) return;
    inbox.href = `/app/forms/${id}`;
    settings.href = `/app/forms/${id}/settings`;
    (location.pathname.replace(/\/$/, '').endsWith('/settings') ? settings : inbox).setAttribute('aria-current', 'page');
  }

  /** After a client-side navigation: open the form in the new URL (if any) and close the rest. */
  function syncActive() {
    const active = formIdFromPath(location.pathname);
    holes.querySelectorAll<HTMLLIElement>('[data-hole]').forEach((li) => setOpen(li, li.dataset.hole === active));
  }

  function render(forms: FormDto[]) {
    holes.querySelectorAll('[data-hole-skel], [data-hole]').forEach((el) => el.remove());
    holes.querySelector<HTMLElement>('[data-holes-error]')!.hidden = true;
    holes.querySelector<HTMLElement>('[data-holes-empty]')!.hidden = forms.length > 0;
    counts.clear();
    // Two forms with the same name get the end of their id, so they can be told apart.
    const seen = new Map<string, number>();
    for (const f of forms) seen.set(f.name, (seen.get(f.name) ?? 0) + 1);
    const frag = document.createDocumentFragment();
    for (const f of forms) {
      const li = tpl.content.firstElementChild!.cloneNode(true) as HTMLLIElement;
      li.dataset.hole = f.id;
      li.dataset.kind = f.kind ?? 'form';
      const a = li.querySelector<HTMLAnchorElement>('a')!;
      a.href = formPath(f);
      li.querySelector('.hole-dot')!.classList.add(`s-${f.status}`);
      li.querySelector('.hole-name')!.textContent = f.name;
      if ((seen.get(f.name) ?? 0) > 1) {
        const sub = li.querySelector<HTMLElement>('.hole-sub')!;
        sub.textContent = f.id.slice(-4);
        sub.hidden = false;
      }
      counts.set(f.id, li.querySelector<HTMLElement>('.hole-count')!);
      frag.appendChild(li);
    }
    holes.prepend(frag);
    holes.removeAttribute('aria-busy');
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
      const forms = await loadForms();
      render(forms);
      loadUnread(forms);
    } catch (err) {
      holes.querySelectorAll('[data-hole-skel]').forEach((el) => el.remove());
      holes.removeAttribute('aria-busy');
      const box = holes.querySelector<HTMLElement>('[data-holes-error]')!;
      box.hidden = false;
      box.title = friendlyError(err);
    }
  }

  document.querySelector('[data-holes-retry]')?.addEventListener('click', () => {
    invalidate('forms');
    refresh();
  });
  window.addEventListener(FORMS_CHANGED, () => refresh());
  window.addEventListener(DATA_REFRESHED, (e) => {
    if ((e as CustomEvent<{ key: string }>).detail.key === 'forms') refresh();
  });
  // Start loading a form's inbox while the pointer is on its link, so the click lands on data.
  holes.addEventListener('pointerover', (e) => {
    const li = (e.target as HTMLElement).closest<HTMLLIElement>('[data-hole]');
    if (li?.dataset.hole && li.dataset.kind !== 'list') prefetchForm(li.dataset.hole);
  });
  window.addEventListener(UNREAD_CHANGED, (e) => {
    const { formId, count, more } = (e as CustomEvent<{ formId: string; count: number; more: boolean }>).detail;
    setCount(formId, count, more);
  });

  return { refresh, syncActive };
}
