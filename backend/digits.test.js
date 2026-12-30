
import test from 'node:test';
import assert from 'node:assert/strict';

import { toDigits } from './digits.js';

test('converts English number words', () => {
  assert.equal(toDigits('four three two one'), '4321');
});

test('converts Hindi number words', () => {
  assert.equal(toDigits('चार तीन दो एक'), '4321');
});

test('converts Hinglish number words', () => {
  assert.equal(toDigits('chaar teen do ek'), '4321');
});

test('converts Devanagari number words', () => {
  assert.equal(toDigits('एक एक सात सात'), '1177');
});

test('converts Hindi compound number chunks', () => {
  assert.equal(toDigits('ग्यारह सतहत्तर'), '1177');
});

test('converts double number words', () => {
  assert.equal(toDigits('double one double seven'), '1177');
});

test('converts triple number words', () => {
  assert.equal(toDigits('triple two'), '222');
});

test('converts Devanagari numerals', () => {
  assert.equal(toDigits('४३२१'), '4321');
});

test('preserves leading zeros', () => {
  assert.equal(toDigits('zero zero four two'), '0042');
});

test('accepts numeric digits', () => {
  assert.equal(toDigits('4321'), '4321');
});

test('rejects unknown words', () => {
  assert.equal(toDigits('four hello two'), '');
});

test('rejects incomplete repetition', () => {
  assert.equal(toDigits('double'), '');
});

test('handles empty input', () => {
  assert.equal(toDigits(''), '');
});
