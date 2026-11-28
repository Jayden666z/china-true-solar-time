'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const path = require('node:path');

const {
  cities,
  isChinaSummerTime,
  getShichen,
  findCity,
  searchCities,
  calculateTrueSolarTime
} = require('../src/index.js');

test('built-in city dataset covers China & overseas hubs', () => {
  assert.ok(cities.length >= 380, `expected >= 380 cities, got ${cities.length}`);
  assert.equal(findCity('乌鲁木齐')?.name, '乌鲁木齐市');
  assert.equal(findCity('成都')?.name, '成都市');
  assert.equal(findCity('洛杉矶')?.timezone, -8);
  assert.ok(searchCities('浙江', 15).length >= 10);
});

test('1986–1991 China DST exact boundaries', () => {
  assert.equal(isChinaSummerTime(1986, 5, 4, 1, 59, 59), false);
  assert.equal(isChinaSummerTime(1986, 5, 4, 2, 0, 0), true);
  assert.equal(isChinaSummerTime(1986, 9, 14, 1, 59, 59), true);
  assert.equal(isChinaSummerTime(1986, 9, 14, 2, 0, 0), false);
  assert.equal(isChinaSummerTime(1988, 7, 15, 9, 20, 0), true);
  assert.equal(isChinaSummerTime(1991, 9, 15, 2, 0, 0), false);
  assert.equal(isChinaSummerTime(1992, 7, 15, 9, 20, 0), false);
});

test('Urumqi noon crosses from Wu to Si shichen', () => {
  const res = calculateTrueSolarTime({
    year: 1996,
    month: 5,
    day: 18,
    hour: 12,
    minute: 0,
    second: 0,
    city: '乌鲁木齐'
  });
  assert.equal(res.trueSolar.formatted, '1996-05-18 09:54:08');
  assert.equal(res.clockShichen.name, '午时');
  assert.equal(res.trueSolarShichen.name, '巳时');
  assert.equal(res.shichenChanged, true);
  assert.equal(res.dayShift, 0);
});

test('Chengdu early morning crosses into previous day Late Zi', () => {
  const res = calculateTrueSolarTime({
    year: 1998,
    month: 8,
    day: 20,
    hour: 0,
    minute: 30,
    second: 0,
    city: '成都'
  });
  assert.equal(res.trueSolar.formatted, '1998-08-19 23:23:02');
  assert.equal(res.dayShift, -1);
  assert.equal(res.clockShichen.name, '早子时');
  assert.equal(res.trueSolarShichen.name, '晚子时');
  assert.equal(res.trueSolarShichen.isLateZi, true);
});

test('1988 Beijing summer auto-detects and subtracts China DST', () => {
  const res = calculateTrueSolarTime({
    year: 1988,
    month: 7,
    day: 15,
    hour: 9,
    minute: 20,
    second: 0,
    city: '北京'
  });
  assert.equal(res.detectedChinaDst, true);
  assert.equal(res.dstApplied, true);
  assert.equal(res.dstOffsetMinutes, -60);
  assert.equal(res.standard.formatted, '1988-07-15 08:20:00');
  assert.equal(res.trueSolar.hour, 7);
});

test('overseas city Los Angeles uses UTC-8 central meridian -120°', () => {
  const res = calculateTrueSolarTime({
    year: 2001,
    month: 10,
    day: 12,
    hour: 15,
    minute: 10,
    second: 0,
    city: '洛杉矶'
  });
  assert.equal(res.timezoneOffsetHours, -8);
  assert.equal(res.centralMeridian, -120);
  assert.equal(res.dstApplied, false);
  assert.ok(res.longitudeOffsetMinutes > 7 && res.longitudeOffsetMinutes < 7.1);
});

test('getShichen covers all 24 hours cleanly', () => {
  assert.equal(getShichen(0).name, '早子时');
  assert.equal(getShichen(1).name, '丑时');
  assert.equal(getShichen(12).name, '午时');
  assert.equal(getShichen(23).name, '晚子时');
});

test('CLI outputs valid JSON matching API', () => {
  const binPath = path.join(__dirname, '..', 'bin', 'solar-time.js');
  const out = execFileSync(process.execPath, [
    binPath,
    '--date', '1996-05-18',
    '--time', '12:00:00',
    '--city', '乌鲁木齐',
    '--json'
  ], { encoding: 'utf8' });
  const parsed = JSON.parse(out);
  assert.equal(parsed.trueSolar.formatted, '1996-05-18 09:54:08');
});
