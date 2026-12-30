import test from 'node:test';
import assert from 'node:assert';
import { toDigits } from './digits.js';

test('spoken digits', () => {
  for (const [said, want] of [['चार तीन दो एक','4321'], ['ग्यारह सतहत्तर','1177'], ['ek ek saat saat','1177'],
    ['double one double seven','1177'], ['८८९०','8890'], ['पाँच छह शून्य दो','5602'], ['1177','1177'], ['pata nahi','']])
    assert.equal(toDigits(said), want, said);
});
