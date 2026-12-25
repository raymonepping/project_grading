const test = require('node:test');
const assert = require('node:assert');
const { validateLink } = require('../src/validate');

test('a good link passes and is normalised', () => {
  const { value, errors } = validateLink({ url: 'https://example.com/a', title: ' A ', tags: ['X'] });
  assert.strictEqual(errors, undefined);
  assert.deepStrictEqual(value, { url: 'https://example.com/a', title: 'A', tags: ['x'] });
});

test('bad input is refused with a reason', () => {
  assert.deepStrictEqual(validateLink({ url: 'ftp://x', title: '' }).errors, ['url must be http or https', 'title is required']);
  assert.deepStrictEqual(validateLink([]).errors, ['body must be a JSON object']);
  assert.ok(validateLink({ url: 'https://x.org', title: 't', tags: 'a' }).errors.includes('tags must be a list of strings'));
});
