#!/usr/bin/env node
'use strict';

const { calculateTrueSolarTime, searchCities } = require('../src/index.js');

function printHelp() {
  console.log(`china-true-solar-time — 真太阳时换算 CLI (https://yuansign.cn/tools/solar-time)

用法:
  solar-time --date YYYY-MM-DD --time HH:MM[:SS] --city 城市名 [选项]
  solar-time --date YYYY-MM-DD --time HH:MM[:SS] --lng 经度 [--tz 时区] [选项]
  solar-time --search 关键词

选项:
  --date <YYYY-MM-DD>   公历日期（默认当前北京时间日期）
  --time <HH:MM[:SS]>   钟表时间（默认当前北京时间）
  --city <name>         内置城市名称，如：成都、乌鲁木齐、杭州、洛杉矶
  --lng <number>        自定义经度（东经正 / 西经负，如 104.07 或 -118.24）
  --tz <number>         标准时区偏移小时（默认自动按城市或 8）
  --dst                 强制扣除 1 小时夏令时
  --no-dst              禁用自动中国历史夏令时扣除
  --search <keyword>    搜索内置城市经度表
  --json                以 JSON 格式输出
  -h, --help            显示帮助信息

示例:
  solar-time --date 1996-05-18 --time 12:00:00 --city 乌鲁木齐
  solar-time --date 1988-07-15 --time 09:20:00 --city 北京
  solar-time --date 2001-10-12 --time 15:10:00 --city 洛杉矶 --json`);
}

function formatOffset(seconds) {
  const sign = seconds >= 0 ? '+' : '-';
  const abs = Math.abs(Math.round(seconds));
  const h = Math.floor(abs / 3600);
  const m = Math.floor((abs % 3600) / 60);
  const s = abs % 60;
  return h > 0 ? `${sign}${h}h ${m}m ${s}s` : `${sign}${m}m ${s}s`;
}

function main() {
  const args = process.argv.slice(2);
  const opts = {};

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '-h' || arg === '--help') {
      printHelp();
      return;
    } else if (arg === '--json') {
      opts.json = true;
    } else if (arg === '--dst') {
      opts.applyDst = true;
    } else if (arg === '--no-dst') {
      opts.applyDst = false;
    } else if (arg.startsWith('--') && i + 1 < args.length) {
      opts[arg.slice(2)] = args[++i];
    }
  }

  if (opts.search) {
    const matches = searchCities(opts.search, 30);
    if (opts.json) {
      console.log(JSON.stringify(matches, null, 2));
      return;
    }
    if (!matches.length) {
      console.log('未找到匹配城市');
      return;
    }
    for (const c of matches) {
      const tzLabel = c.timezone >= 0 ? `UTC+${c.timezone}` : `UTC${c.timezone}`;
      console.log(`${c.name} (${c.region})  lng=${c.longitude}  ${tzLabel}`);
    }
    return;
  }

  const nowBj = new Date(Date.now() + 8 * 3600 * 1000);
  const dateStr = opts.date || `${nowBj.getUTCFullYear()}-${String(nowBj.getUTCMonth() + 1).padStart(2, '0')}-${String(nowBj.getUTCDate()).padStart(2, '0')}`;
  const timeStr = opts.time || `${String(nowBj.getUTCHours()).padStart(2, '0')}:${String(nowBj.getUTCMinutes()).padStart(2, '0')}:${String(nowBj.getUTCSeconds()).padStart(2, '0')}`;

  const [year, month, day] = dateStr.split('-').map(Number);
  const [hour = 0, minute = 0, second = 0] = timeStr.split(':').map(Number);

  const calcInput = {
    year,
    month,
    day,
    hour,
    minute,
    second,
    city: opts.city || (opts.lng === undefined ? '北京市' : undefined),
    longitude: opts.lng !== undefined ? Number(opts.lng) : undefined,
    timezoneOffsetHours: opts.tz !== undefined ? Number(opts.tz) : undefined,
    applyDst: opts.applyDst
  };

  const res = calculateTrueSolarTime(calcInput);
  if (opts.json) {
    console.log(JSON.stringify(res, null, 2));
    return;
  }

  const place = res.city ? `${res.city.name} (${res.city.region})` : '自定义地点';
  const shiftText = res.dayShift === 0 ? '未跨日' : (res.dayShift < 0 ? `早 ${Math.abs(res.dayShift)} 天` : `晚 ${res.dayShift} 天`);
  console.log(`地点:         ${place} (经度 ${res.longitude}°, 中央经线 ${res.centralMeridian}°)`);
  console.log(`原始钟表时间: ${res.civil.formatted} (${res.clockShichen.name})`);
  console.log(`夏令时校正:   ${res.dstApplied ? '-60m 0s (已扣除)' : '0m 0s (未启用)'}`);
  console.log(`经度时差:     ${formatOffset(res.longitudeOffsetMinutes * 60)}`);
  console.log(`地方平太阳时: ${res.meanSolar.formatted}`);
  console.log(`均时差(EoT):  ${formatOffset(res.equationOfTimeMinutes * 60)} (年内第 ${res.dayOfYear} 天)`);
  console.log(`总偏移量:     ${formatOffset(res.totalOffsetSeconds)}`);
  console.log(`真太阳时:     ${res.trueSolar.formatted} (${res.trueSolarShichen.name} · ${shiftText})`);
  if (res.shichenChanged) {
    console.log(`提示:         真太阳时校正后时辰/日期已发生变化 (${res.clockShichen.name} -> ${res.trueSolarShichen.name})`);
  }
}

try {
  main();
} catch (err) {
  console.error(`错误: ${err.message}`);
  process.exit(1);
}
