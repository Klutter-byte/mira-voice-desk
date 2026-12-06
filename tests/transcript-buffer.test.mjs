import test from 'node:test';
import assert from 'node:assert/strict';
import { appendTranscriptFragment, takeTranscriptBuffer, resetTranscriptBuffers } from '../transcript-buffer.mjs';

test('joins streamed fragments while preserving spaces at fragment boundaries', () => {
  const buffers = { caller: '', mira: '' };
  appendTranscriptFragment(buffers, 'caller', 'I would ');
  appendTranscriptFragment(buffers, 'caller', 'like to book ');
  appendTranscriptFragment(buffers, 'caller', 'an appointment.');
  assert.equal(takeTranscriptBuffer(buffers, 'caller'), 'I would like to book an appointment.');
  assert.equal(buffers.caller, '');
});

test('preserves a whitespace-only chunk between streamed words', () => {
  const buffers = { caller: '', mira: '' };
  appendTranscriptFragment(buffers, 'caller', 'book');
  appendTranscriptFragment(buffers, 'caller', ' ');
  appendTranscriptFragment(buffers, 'caller', 'the');
  assert.equal(takeTranscriptBuffer(buffers, 'caller'), 'book the');
});

test('keeps caller and Mira buffers independent', () => {
  const buffers = { caller: '', mira: '' };
  appendTranscriptFragment(buffers, 'caller', 'Hello');
  appendTranscriptFragment(buffers, 'mira', 'Hi there');
  assert.equal(takeTranscriptBuffer(buffers, 'mira'), 'Hi there');
  assert.equal(takeTranscriptBuffer(buffers, 'caller'), 'Hello');
});

test('ignores empty fragments, sanitizes control characters, and enforces a bound', () => {
  const buffers = { caller: '', mira: '' };
  assert.equal(appendTranscriptFragment(buffers, 'caller', '  '), null);
  appendTranscriptFragment(buffers, 'caller', 'one\ntwo');
  assert.equal(takeTranscriptBuffer(buffers, 'caller'), 'one two');
  appendTranscriptFragment(buffers, 'caller', 'abcdef', 4);
  assert.equal(takeTranscriptBuffer(buffers, 'caller'), 'cdef');
});

test('reset removes unfinished fragments for both speakers', () => {
  const buffers = { caller: 'unfinished caller', mira: 'unfinished Mira' };
  resetTranscriptBuffers(buffers);
  assert.deepEqual(buffers, { caller: '', mira: '' });
});
