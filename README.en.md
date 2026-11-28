# china-true-solar-time

[![CI](https://github.com/Jayden666z/china-true-solar-time/actions/workflows/ci.yml/badge.svg)](https://github.com/Jayden666z/china-true-solar-time/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-B48A52.svg)](./LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-2E6B55.svg)](#)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-yuansign.cn-8A6232.svg)](https://yuansign.cn/tools/solar-time)

[中文文档](./README.md) | **[Live Web Calculator ↗](https://yuansign.cn/tools/solar-time)**

A **zero-dependency** True Solar Time (真太阳时) calculator & CLI implemented identically in **JavaScript/TypeScript** and **Go**.

Includes:
- **382 built-in cities** (all Chinese municipalities & prefecture-level cities, Hong Kong/Macao/Taiwan, and major global cities) + arbitrary longitude & timezone support
- **Equation of Time (EoT)** astronomical correction
- **Exact 1986–1991 China Mainland Daylight Saving Time (DST)** auto-detection
- **Traditional Chinese 12 Shichen (十二时辰)** mapping with Early Zi (`00:00–01:00`) / Late Zi (`23:00–24:00`) distinction and cross-day / cross-shichen shift detection

---

## Quick Start

### CLI

```bash
node bin/solar-time.js --date 1996-05-18 --time 12:00:00 --city 乌鲁木齐
node bin/solar-time.js --date 1998-08-20 --time 00:30:00 --city 成都 --json
node bin/solar-time.js --date 2001-10-12 --time 15:10:00 --lng -118.24 --tz -8
```

### JavaScript / TypeScript

```ts
import { calculateTrueSolarTime, isChinaSummerTime } from 'china-true-solar-time';

const res = calculateTrueSolarTime({
  year: 1996,
  month: 5,
  day: 18,
  hour: 12,
  minute: 0,
  second: 0,
  city: '乌鲁木齐'
});

console.log(res.trueSolar.formatted); // "1996-05-18 09:54:08"
console.log(res.shichenChanged);      // true (午时 -> 巳时)
console.log(isChinaSummerTime(1988, 7, 15, 9, 20)); // true
```

### Go

```bash
go get github.com/Jayden666z/china-true-solar-time
```

```go
res, err := solartime.Calculate(solartime.Options{
    CivilTime: time.Date(1996, 5, 18, 12, 0, 0, 0, time.UTC),
    CityName:  "乌鲁木齐",
})
```

---

## Live Demo & Related Project

Extracted and open-sourced from **[YuanSign (元象八字)](https://yuansign.cn/)**, a transparent Chinese calendar & BaZi classical texts study app (iOS & Android):

- [Online True Solar Time Calculator (Free, No Ads)](https://yuansign.cn/tools/solar-time)
- [YuanSign Official Website](https://yuansign.cn/)

## License

[MIT](./LICENSE)
