'use strict';

const cities = require('../data/cities.json');

/**
 * 1986–1991 年中国大陆历史夏令时精确起止区间 [startMonth, startDay, endMonth, endDay]
 * 均自当日 02:00 起至结束日 02:00 止（前闭后开）。
 */
const CHINA_DST_RANGES = Object.freeze({
  1986: Object.freeze([5, 4, 9, 14]),
  1987: Object.freeze([4, 12, 9, 13]),
  1988: Object.freeze([4, 17, 9, 11]),
  1989: Object.freeze([4, 16, 9, 17]),
  1990: Object.freeze([4, 15, 9, 16]),
  1991: Object.freeze([4, 14, 9, 15])
});

const SHICHEN_LIST = Object.freeze([
  Object.freeze({ branch: '子', name: '子时', range: '23:00–01:00' }),
  Object.freeze({ branch: '丑', name: '丑时', range: '01:00–03:00' }),
  Object.freeze({ branch: '寅', name: '寅时', range: '03:00–05:00' }),
  Object.freeze({ branch: '卯', name: '卯时', range: '05:00–07:00' }),
  Object.freeze({ branch: '辰', name: '辰时', range: '07:00–09:00' }),
  Object.freeze({ branch: '巳', name: '巳时', range: '09:00–11:00' }),
  Object.freeze({ branch: '午', name: '午时', range: '11:00–13:00' }),
  Object.freeze({ branch: '未', name: '未时', range: '13:00–15:00' }),
  Object.freeze({ branch: '申', name: '申时', range: '15:00–17:00' }),
  Object.freeze({ branch: '酉', name: '酉时', range: '17:00–19:00' }),
  Object.freeze({ branch: '戌', name: '戌时', range: '19:00–21:00' }),
  Object.freeze({ branch: '亥', name: '亥时', range: '21:00–23:00' })
]);

function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatUtcTimestamp(ms) {
  const d = new Date(ms);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
    second: d.getUTCSeconds(),
    date: `${String(d.getUTCFullYear()).padStart(4, '0')}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`,
    time: `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}:${pad2(d.getUTCSeconds())}`,
    formatted: `${String(d.getUTCFullYear()).padStart(4, '0')}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())} ${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}:${pad2(d.getUTCSeconds())}`
  };
}

/**
 * 判断给定的钟表时间是否落在中国大陆 1986–1991 年夏令时区间内。
 */
function isChinaSummerTime(year, month, day, hour = 0, minute = 0, second = 0) {
  const bounds = CHINA_DST_RANGES[year];
  if (!bounds) return false;
  const clock = Date.UTC(year, month - 1, day, hour, minute, second);
  const start = Date.UTC(year, bounds[0] - 1, bounds[1], 2, 0, 0);
  const end = Date.UTC(year, bounds[2] - 1, bounds[3], 2, 0, 0);
  return clock >= start && clock < end;
}

/**
 * 根据小时（0–23）获取传统十二时辰信息（区分早子时 00:00–01:00 与晚子时 23:00–24:00）。
 */
function getShichen(hour) {
  const h = ((hour % 24) + 24) % 24;
  if (h === 23) {
    return { branch: '子', name: '晚子时', range: '23:00–24:00', isLateZi: true, isEarlyZi: false };
  }
  if (h === 0) {
    return { branch: '子', name: '早子时', range: '00:00–01:00', isLateZi: false, isEarlyZi: true };
  }
  const item = SHICHEN_LIST[Math.floor((h + 1) / 2) % 12];
  return { branch: item.branch, name: item.name, range: item.range, isLateZi: false, isEarlyZi: false };
}

/**
 * 计算均时差（Equation of Time），单位为分钟。
 * @param {number} dayOfYear 年内第几天（1–366）
 * @returns {number}
 */
function equationOfTimeMinutes(dayOfYear) {
  const b = ((2 * Math.PI) / 365) * (dayOfYear - 81);
  return 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
}

/**
 * 按名称模糊查找内置城市（精确匹配优先，其次前缀匹配，最后子串匹配）。
 */
function findCity(query) {
  if (!query || typeof query !== 'string') return null;
  const q = query.trim().toLowerCase();
  if (!q) return null;
  const exact = cities.find((c) => c.name.toLowerCase() === q || c.name.replace(/[市县区]$/, '').toLowerCase() === q);
  if (exact) return exact;
  const prefix = cities.find((c) => c.name.toLowerCase().startsWith(q));
  if (prefix) return prefix;
  return cities.find((c) => c.name.toLowerCase().includes(q) || c.region.toLowerCase().includes(q)) || null;
}

/**
 * 搜索所有匹配的城市列表。
 */
function searchCities(query, limit = 20) {
  if (!query || typeof query !== 'string') return cities.slice(0, limit);
  const q = query.trim().toLowerCase();
  if (!q) return cities.slice(0, limit);
  const out = [];
  for (const c of cities) {
    if (c.name.toLowerCase().includes(q) || c.region.toLowerCase().includes(q)) {
      out.push(c);
      if (out.length >= limit) break;
    }
  }
  return out;
}

/**
 * 计算地方平太阳时与真太阳时。
 *
 * @param {object} options
 * @param {number} options.year 公历年
 * @param {number} options.month 公历月（1–12）
 * @param {number} options.day 公历日（1–31）
 * @param {number} [options.hour=0] 时（0–23）
 * @param {number} [options.minute=0] 分（0–59）
 * @param {number} [options.second=0] 秒（0–59）
 * @param {string} [options.city] 可选，内置城市名称（如 "成都市" / "成都" / "乌鲁木齐" / "洛杉矶"）
 * @param {number} [options.longitude] 经度（东经为正，西经为负，-180 至 180）；传 city 时可省略
 * @param {number} [options.timezoneOffsetHours] 标准时区偏移（小时），默认 8（北京时间）或自动取城市时区
 * @param {boolean} [options.autoChinaDst=true] 中国大陆城市在 1986–1991 夏令时区间内是否自动扣除 1 小时
 * @param {boolean} [options.applyDst] 显式指定是否扣除 1 小时夏令时（优先级高于 autoChinaDst）
 */
function calculateTrueSolarTime(options) {
  if (!options || typeof options !== 'object') {
    throw new TypeError('options must be an object');
  }

  let matchedCity = null;
  if (options.city) {
    matchedCity = findCity(options.city);
    if (!matchedCity && options.longitude === undefined) {
      throw new Error(`City not found: ${options.city}`);
    }
  }

  const year = Number(options.year);
  const month = Number(options.month);
  const day = Number(options.day);
  const hour = options.hour !== undefined ? Number(options.hour) : 0;
  const minute = options.minute !== undefined ? Number(options.minute) : 0;
  const second = options.second !== undefined ? Number(options.second) : 0;

  if (![year, month, day, hour, minute, second].every(Number.isFinite)) {
    throw new RangeError('Invalid date or time components');
  }

  const longitude = options.longitude !== undefined
    ? Number(options.longitude)
    : (matchedCity ? matchedCity.longitude : NaN);

  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    throw new RangeError('longitude must be a finite number between -180 and 180');
  }

  const timezoneOffsetHours = options.timezoneOffsetHours !== undefined
    ? Number(options.timezoneOffsetHours)
    : (matchedCity ? matchedCity.timezone : 8);

  if (!Number.isFinite(timezoneOffsetHours) || timezoneOffsetHours < -12 || timezoneOffsetHours > 14) {
    throw new RangeError('timezoneOffsetHours must be between -12 and 14');
  }

  const isMainland = matchedCity ? matchedCity.chinaMainland : (timezoneOffsetHours === 8);
  const detectedChinaDst = isMainland && timezoneOffsetHours === 8 && isChinaSummerTime(year, month, day, hour, minute, second);
  const autoChinaDst = options.autoChinaDst !== undefined ? Boolean(options.autoChinaDst) : true;
  const dstApplied = options.applyDst !== undefined ? Boolean(options.applyDst) : (autoChinaDst && detectedChinaDst);

  const civilMs = Date.UTC(year, month - 1, day, hour, minute, second);
  const dstOffsetMinutes = dstApplied ? -60 : 0;
  const standardMs = civilMs + dstOffsetMinutes * 60 * 1000;
  const utcMs = standardMs - timezoneOffsetHours * 3600 * 1000;
  const utcDate = new Date(utcMs);
  const yearStartUtcMs = Date.UTC(utcDate.getUTCFullYear(), 0, 1, 0, 0, 0);
  const dayOfYear = Math.floor((utcMs - yearStartUtcMs) / 86400000) + 1;

  const centralMeridian = timezoneOffsetHours * 15;
  const longitudeOffsetMinutes = (longitude - centralMeridian) * 4;
  const eotMinutes = equationOfTimeMinutes(dayOfYear);

  const meanSolarMs = standardMs + Math.round(longitudeOffsetMinutes * 60) * 1000;
  const solarOffsetSeconds = Math.round((longitudeOffsetMinutes + eotMinutes) * 60);
  const trueSolarMs = standardMs + solarOffsetSeconds * 1000;
  const totalOffsetSeconds = dstOffsetMinutes * 60 + solarOffsetSeconds;

  const civil = formatUtcTimestamp(civilMs);
  const standard = formatUtcTimestamp(standardMs);
  const meanSolar = formatUtcTimestamp(meanSolarMs);
  const trueSolar = formatUtcTimestamp(trueSolarMs);

  const civilDayIdx = Math.floor(Date.UTC(civil.year, civil.month - 1, civil.day) / 86400000);
  const solarDayIdx = Math.floor(Date.UTC(trueSolar.year, trueSolar.month - 1, trueSolar.day) / 86400000);
  const dayShift = solarDayIdx - civilDayIdx;

  const clockShichen = getShichen(civil.hour);
  const trueSolarShichen = getShichen(trueSolar.hour);

  return {
    city: matchedCity,
    longitude,
    timezoneOffsetHours,
    centralMeridian,
    dayOfYear,
    detectedChinaDst,
    dstApplied,
    dstOffsetMinutes,
    longitudeOffsetMinutes,
    equationOfTimeMinutes: eotMinutes,
    solarOffsetSeconds,
    totalOffsetSeconds,
    totalOffsetMinutes: totalOffsetSeconds / 60,
    dayShift,
    shichenChanged: clockShichen.name !== trueSolarShichen.name || dayShift !== 0,
    clockShichen,
    trueSolarShichen,
    civil,
    standard,
    meanSolar,
    trueSolar
  };
}

module.exports = {
  CHINA_DST_RANGES,
  SHICHEN_LIST,
  cities,
  isChinaSummerTime,
  getShichen,
  equationOfTimeMinutes,
  findCity,
  searchCities,
  calculateTrueSolarTime
};
