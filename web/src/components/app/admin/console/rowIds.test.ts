import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

describe('components shown once per row', () => {
  it("don't hard-code element ids, so each label points at its own input", () => {
    for (const file of ['BlockButton.vue', 'SubmissionContents.vue']) {
      const source = readFileSync(fileURLToPath(new URL(file, import.meta.url)), 'utf8');
      expect(source, file).not.toMatch(/\s(id|for|aria-labelledby|aria-describedby|aria-controls)="[^"]+"/);
    }
  });
});
