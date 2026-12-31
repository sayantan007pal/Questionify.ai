import { describe, expect, it } from '@jest/globals';
import { readEvents } from './api';

describe('chat answer events', () => {
  it('reads the finished events and leaves out one that is still arriving', () => {
    const body = 'data: {"text":"Who"}\n\ndata: {"text":"Who is it\\n\\nfor?"}\n\ndata: {"succ';

    expect(readEvents(body)).toEqual([{ text: 'Who' }, { text: 'Who is it\n\nfor?' }]);
    expect(readEvents('')).toEqual([]);
  });
});
