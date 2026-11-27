import test from 'node:test';
import assert from 'node:assert/strict';
import { gregorianDay, projectedStart } from './arithmetic.js';
import { convertDate } from './calendar.js';

test('published year starts and calendar boundaries', () => {
  for (const [bs, ad] of [
    ['2081-01-01','2024-04-13'], ['2081-12-31','2025-04-13'],
    ['2082-01-01','2025-04-14'], ['2083-01-01','2026-04-14'],
    ['2083-12-30','2027-04-13']
  ]) {
    assert.equal(convertDate(bs,'bs').ad, ad);
    assert.equal(convertDate(ad,'ad').bs, bs);
  }
  assert.equal(convertDate('२०८३-०१-०१','bs').ad,'2026-04-14');
});
test('every verified AD day round trips and increases in BS order', () => {
  let previous = '';
  for (let ms = Date.UTC(2024,3,13); ms <= Date.UTC(2027,3,13); ms += 86400000) {
    const ad = new Date(ms).toISOString().slice(0,10);
    const {bs} = convertDate(ad,'ad');
    assert.ok(bs > previous);
    assert.equal(convertDate(bs,'bs').ad, ad);
    previous = bs;
  }
});
test('rejects invalid dates', () => {
  for (const [date,calendar] of [
    ['2025-02-29','ad'],
    ['2083-06-32','bs'],['2083-00-01','bs'],['2083-01-00','bs'],
    ['2083-xx-01','bs']
  ]) assert.throws(() => convertDate(date,calendar),RangeError);
});
test('projected years round trip beyond JS Date and through year zero', () => {
  for (const year of ['-123456789012345678901234','-0001','0000','0001','2080','2084','10000','123456789012345678901234']) {
    for (let m = 1; m <= 12; m++) {
      const bs = year + '-' + String(m).padStart(2,'0') + '-01';
      const pair = convertDate(bs,'bs');
      assert.equal(pair.accuracy,'projected');
      assert.deepEqual(convertDate(pair.ad,'ad'),pair);
    }
  }
  assert.equal(convertDate('2024-04-12','ad').accuracy,'projected');
  assert.equal(convertDate('2027-04-14','ad').bs,'2084-01-01');
  assert.equal(convertDate('2027-04-13','ad').accuracy,'verified');
});
test('Gregorian century leap rules', () => {
  for (const year of ['1600','2000','2400','10000']) {
    const ad = year + '-02-29';
    assert.equal(convertDate(convertDate(ad,'ad').bs,'bs').ad,ad);
  }
  for (const year of ['1900','2100']) assert.throws(()=>convertDate(year+'-02-29','ad'));
});

test('projection alone matches every published month start in BS 2081–2083', () => {
  for (let year = 2081; year <= 2083; year++) {
    for (let month = 1; month <= 12; month++) {
      const bs = year + '-' + String(month).padStart(2,'0') + '-01';
      const {ad, accuracy} = convertDate(bs, 'bs');
      assert.equal(accuracy, 'verified');
      const [y,m,d] = ad.split('-').map(Number);
      assert.equal(projectedStart(BigInt(year),month), gregorianDay(BigInt(y),m,d), bs);
    }
  }
  assert.equal(projectedStart(2082n,10), gregorianDay(2026n,1,15));
});
