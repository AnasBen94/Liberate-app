import { describe, expect, it } from 'vitest';

import { fmtDuration, preview } from '@/lib/social/format';

describe('social helpers', () => {
  it('formats voice note durations', () => {
    expect(fmtDuration(0)).toBe('0:00');
    expect(fmtDuration(12400)).toBe('0:12');
    expect(fmtDuration(120000)).toBe('2:00');
    expect(fmtDuration(null)).toBe('0:00');
  });
  it('previews each message kind for the chat list', () => {
    expect(preview({ kind: 'voice', body: null, durationMs: 7000 })).toBe('Note vocale · 0:07');
    expect(preview({ kind: 'photo', body: null, durationMs: null })).toBe('Photo');
    expect(preview({ kind: 'photo', body: 'midi', durationMs: null })).toBe('Photo · midi');
    expect(preview({ kind: 'text', body: 'salut', durationMs: null })).toBe('salut');
  });
});
