const test = require('node:test');
const assert = require('node:assert/strict');

const { readPagination, isUuid } = require('../backend/lib/http');
const { bm25Rank, normalizeText, tokenize } = require('../backend/lib/bm25_search');
const {
  normalizeSkillTargets,
  normalizeCourseSkillTargets,
} = require('../backend/lib/content_targets');

test('readPagination returns the default page', () => {
  assert.deepEqual(readPagination({ query: {} }), {
    limit: 20,
    offset: 0,
    take: 20,
    skip: 0,
  });
});

test('readPagination accepts valid values and rejects invalid values', () => {
  assert.deepEqual(readPagination({ query: { limit: '50', offset: '10' } }), {
    limit: 50,
    offset: 10,
    take: 50,
    skip: 10,
  });

  for (const query of [
    { limit: '0' },
    { limit: '101' },
    { limit: '1.5' },
    { offset: '-1' },
    { offset: 'not-a-number' },
  ]) {
    assert.throws(
      () => readPagination({ query }),
      error => error.status === 400,
    );
  }
});

test('isUuid recognizes UUIDs and rejects malformed identifiers', () => {
  assert.equal(isUuid('550e8400-e29b-41d4-a716-446655440000'), true);
  assert.equal(isUuid('not-a-uuid'), false);
  assert.equal(isUuid(undefined), false);
});

test('normalizeText strips markup and Vietnamese accents', () => {
  assert.equal(
    normalizeText('<p>Đặng Thị Hương&nbsp;&amp; Python</p>'),
    'dang thi huong and python',
  );
});

test('tokenize returns normalized word tokens', () => {
  assert.deepEqual(tokenize('Xin chào, thế giới!'), ['xin', 'chao', 'the', 'gioi']);
});

test('bm25Rank ranks title matches above body-only matches', () => {
  const ranked = bm25Rank([
    { id: 'body-match', searchFields: { body: 'python' } },
    { id: 'title-match', searchFields: { title: 'python' } },
  ], 'python');

  const scores = Object.fromEntries(ranked.map(item => [item.id, item.bm25Score]));
  assert.ok(scores['title-match'] > scores['body-match']);
});

test('bm25Rank returns zero scores for an empty query', () => {
  assert.deepEqual(
    bm25Rank([{ id: 'one', searchFields: { title: 'Python' } }], '  ').map(item => item.bm25Score),
    [0],
  );
});

test('normalizeSkillTargets trims and deduplicates skill IDs', () => {
  assert.deepEqual(normalizeSkillTargets([
    { skillId: ' skill-a ' },
    { skillId: 'skill-a', level: 4 },
    { skillId: 'skill-b', level: 2 },
  ]), [
    { skillId: 'skill-a', level: 4 },
    { skillId: 'skill-b', level: 2 },
  ]);
});

test('normalizeSkillTargets rejects invalid targets', () => {
  assert.throws(
    () => normalizeSkillTargets([{ skillId: 'skill-a', level: 9 }]),
    error => error.status === 400,
  );
  assert.throws(
    () => normalizeSkillTargets('not-an-array'),
    error => error.status === 400,
  );
});

test('normalizeCourseSkillTargets applies reward defaults', () => {
  assert.deepEqual(normalizeCourseSkillTargets([{ skillId: 'skill-a' }]), [{
    skillId: 'skill-a',
    level: 1,
    maxProgress: 100,
    increaseAmount: 0,
  }]);
});

test('normalizeCourseSkillTargets rejects out-of-range rewards', () => {
  assert.throws(
    () => normalizeCourseSkillTargets([{ skillId: 'skill-a', increaseAmount: 101 }]),
    error => error.status === 400,
  );
});
