import { parseJson } from '../../src/utils/jsonRepair';

// Reply shapes the agents' old hand-written parsers had to handle
describe('parseJson', () => {
  it.each([
    ['plain object', '{"a":1}', { a: 1 }],
    ['fenced json block', 'Here you go:\n```json\n{"a":1}\n```\nThanks', { a: 1 }],
    ['fence without language', '```\n{"a":1}\n```', { a: 1 }],
    ['prose around an object', 'Sure! {"a":{"b":[1,2]}} Hope that helps.', { a: { b: [1, 2] } }],
    ['array with prose before it', 'Topics: [{"name":"x"}]', [{ name: 'x' }]],
    ['braces inside strings', '{"code":"if (x) { y(); }"}', { code: 'if (x) { y(); }' }],
    ['trailing comma', '{"a":1,}', { a: 1 }],
  ])('%s', (_, reply, expected) => {
    expect(parseJson(reply, 'test')).toEqual(expected);
  });

  it('throws when the reply has no JSON', () => {
    expect(() => parseJson('I cannot help with that.', 'Judge')).toThrow('Judge: model reply is not valid JSON');
  });
});
