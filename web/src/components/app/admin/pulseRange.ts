import { ref } from 'vue';
import type { PulseRange } from '@sendm8/shared';

/** The overview's period, shared by Pulse and Lists: picking one in either sets both, so they read the same days. */
export const pulseDays = ref<PulseRange>(30);
