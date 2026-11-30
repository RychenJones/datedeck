import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

const ai = createRequire(import.meta.url)('./ask_ai_lib.js');

function answer(picks, stopReason = 'end_turn') {
  return {
    stop_reason: stopReason,
    content: [{ type: 'text', text: JSON.stringify({ picks }) }],
  };
}

function fakeStore() {
  const values = new Map();
  return {
    get: (key) => values.get(key) ?? null,
    set: (key, value) => values.set(key, value),
  };
}

describe('isAllowed', () => {
  it('lets in only the listed emails, in any letter case', () => {
    const allowed = 'demo@example.com, Second@Example.com';

    expect(ai.isAllowed(allowed, 'demo@example.com')).toBe(true);
    expect(ai.isAllowed(allowed, 'second@example.COM')).toBe(true);
    expect(ai.isAllowed(allowed, 'classmate@example.com')).toBe(false);
  });

  it('lets nobody in when the setting is empty', () => {
    expect(ai.isAllowed('', 'demo@example.com')).toBe(false);
    expect(ai.isAllowed(undefined, 'demo@example.com')).toBe(false);
    expect(ai.isAllowed(' , ', '')).toBe(false);
  });
});

describe('buildRequestBody', () => {
  it('asks the cheap model for JSON, with the question and the ideas', () => {
    const body = ai.buildRequestBody('cheap outdoor date', [{ id: 'a', title: 'Hike' }]);

    expect(body.model).toBe('claude-haiku-5-5');
    expect(body.output_config.format.type).toBe('json_schema');
    expect(body.messages[0].content).toContain('cheap outdoor date');
    expect(body.messages[0].content).toContain('"title":"Hike"');
  });
});

describe('parsePicks', () => {
  it('keeps real ideas with their reasons', () => {
    expect(ai.parsePicks(answer([{ id: 'a', reason: ' Free and outside ' }]), ['a'])).toEqual([
      { id: 'a', reason: 'Free and outside' },
    ]);
  });

  it('drops ideas that do not exist and repeated ideas', () => {
    const picks = [
      { id: 'made-up', reason: 'x' },
      { id: 'a', reason: 'y' },
      { id: 'a', reason: 'z' },
    ];

    expect(ai.parsePicks(answer(picks), ['a'])).toEqual([{ id: 'a', reason: 'y' }]);
  });

  it('shows at most three ideas', () => {
    const picks = ['a', 'b', 'c', 'd'].map((id) => ({ id, reason: 'r' }));

    expect(ai.parsePicks(answer(picks), ['a', 'b', 'c', 'd'])).toHaveLength(3);
  });

  it('shows nothing when the AI declines', () => {
    expect(ai.parsePicks({ stop_reason: 'refusal', content: [] }, ['a'])).toEqual([]);
  });

  it('fails on a cut-off or broken answer', () => {
    expect(() => ai.parsePicks(answer([], 'max_tokens'), ['a'])).toThrow();
    const broken = {
      stop_reason: 'end_turn',
      content: [{ type: 'text', text: 'not json' }],
    };
    expect(() => ai.parsePicks(broken, ['a'])).toThrow();
  });
});

describe('takeRateLimit', () => {
  const now = 1_000_000;

  it('stops one person at the limit without stopping anyone else', () => {
    const store = fakeStore();
    for (let i = 0; i < ai.USER_LIMIT; i += 1) {
      expect(ai.takeRateLimit(store, 'a', now)).toBe(true);
    }

    expect(ai.takeRateLimit(store, 'a', now)).toBe(false);
    expect(ai.takeRateLimit(store, 'b', now)).toBe(true);
  });

  it('lets a person ask again after an hour', () => {
    const store = fakeStore();
    for (let i = 0; i < ai.USER_LIMIT; i += 1) ai.takeRateLimit(store, 'a', now);

    expect(ai.takeRateLimit(store, 'a', now + 60 * 60 * 1000 + 1)).toBe(true);
  });

  it('stops everyone at the total limit', () => {
    const store = fakeStore();
    store.set('ask_ai:total', JSON.stringify({ used: ai.TOTAL_LIMIT, resetAt: now + 1 }));

    expect(ai.takeRateLimit(store, 'a', now)).toBe(false);
  });
});
