import { nextTick, onBeforeUnmount, onMounted, reactive, ref, type Ref } from 'vue';
import { api } from '../../../lib/api/endpoints';
import { clipText } from '../../../lib/api/adapters';
import { friendlyError } from '../../../lib/api/errors';
import { toast } from '../../../lib/toast';
import { t } from '../../../i18n';
import type { Channel } from '../../../lib/api/types';
import { chanState, validateRename, type ChanState } from './channelHelpers';

interface ChannelOptions {
  /** Test emails through our sender count towards today's budget. */
  byok: Ref<boolean>;
  used: Ref<number>;
}

/** The form's channels as routing slips: test, rename, switch on/off, remove, rotate secrets. */
export function useChannels(initial: Channel[], { byok, used }: ChannelOptions) {
  const chans = reactive<ChanState[]>(initial.map((c) => chanState(c)));

  /** Keeps "2 min ago" on test results fresh. */
  const clock = ref(Date.now());
  let clockTimer = 0;
  onMounted(() => (clockTimer = window.setInterval(() => (clock.value = Date.now()), 30_000)));
  onBeforeUnmount(() => window.clearInterval(clockTimer));

  async function sendTest(c: ChanState) {
    if (c.testing) return;
    c.testing = true;
    c.announce = t.settings.channelToasts.sendingTest({ label: c.label });
    try {
      await api.testChannel(c.id);
      c.lastTest = { at: Date.now(), ok: true, message: c.type === 'email' ? t.settings.test.emailSent : t.settings.test.delivered };
      c.announce = t.settings.channelToasts.testWorked({ label: c.label });
      if (c.type === 'email' && !byok.value) used.value++;
    } catch (err) {
      c.lastTest = { at: Date.now(), ok: false, message: clipText(friendlyError(err)) };
      c.announce = t.settings.channelToasts.testFailed({ label: c.label, error: c.lastTest.message });
    } finally {
      clock.value = Date.now();
      c.testing = false;
    }
  }

  async function startRename(c: ChanState) {
    c.renaming = true;
    c.renameDraft = c.label;
    c.renameError = '';
    await nextTick();
    (document.getElementById(`fs-rename-${c.id}`) as HTMLInputElement | null)?.select();
  }
  async function stopRename(c: ChanState) {
    c.renaming = false;
    c.renameError = '';
    await nextTick();
    document.getElementById(`fs-rename-btn-${c.id}`)?.focus();
  }
  async function saveRename(c: ChanState) {
    const label = c.renameDraft.trim();
    c.renameError = validateRename(label);
    if (c.renameError) return;
    if (label === c.label) return stopRename(c);
    c.busy = true;
    try {
      const dto = await api.updateChannel(c.id, { label });
      c.label = dto.label;
      toast(t.settings.channelToasts.renamed({ label: dto.label }));
      await stopRename(c);
    } catch (err) {
      c.renameError = friendlyError(err);
    } finally {
      c.busy = false;
    }
  }

  async function toggleChannel(c: ChanState) {
    const on = c.enabled;
    c.busy = true;
    try {
      await api.updateChannel(c.id, { enabled: on });
      toast(on ? t.settings.channelToasts.on({ label: c.label }) : t.settings.channelToasts.off({ label: c.label }));
    } catch (err) {
      c.enabled = !on;
      const v = { label: c.label, error: friendlyError(err) };
      toast(on ? t.settings.channelToasts.switchOnFailed(v) : t.settings.channelToasts.switchOffFailed(v));
    } finally {
      c.busy = false;
    }
  }

  async function removeChannel(c: ChanState) {
    c.busy = true;
    try {
      await api.deleteChannel(c.id);
      const i = chans.indexOf(c);
      if (i >= 0) chans.splice(i, 1);
      toast(t.settings.channelToasts.removed({ label: c.label }));
      nextTick(() => document.getElementById('fs-add-channel')?.focus());
    } catch (err) {
      c.busy = false;
      c.confirmRemove = false;
      toast(t.settings.channelToasts.removeFailed({ error: friendlyError(err) }));
    }
  }
  async function askRemove(c: ChanState) {
    c.confirmRemove = true;
    await nextTick();
    document.getElementById(`fs-keep-${c.id}`)?.focus();
  }
  async function keep(c: ChanState) {
    c.confirmRemove = false;
    await nextTick();
    document.getElementById(`fs-remove-${c.id}`)?.focus();
  }

  async function rotate(c: ChanState) {
    if (c.busy) return;
    c.busy = true;
    try {
      const dto = await api.rotateSecret(c.id);
      c.secret = dto.secret;
      c.reveal = true;
      toast(t.settings.channelToasts.rotated);
    } catch (err) {
      toast(t.settings.channelToasts.rotateFailed({ error: friendlyError(err) }));
    } finally {
      c.busy = false;
    }
  }

  return { chans, clock, sendTest, startRename, stopRename, saveRename, toggleChannel, removeChannel, askRemove, keep, rotate };
}
