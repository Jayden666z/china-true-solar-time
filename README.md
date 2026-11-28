# china-true-solar-time · 中国与全球真太阳时换算库 & CLI

[![CI](https://github.com/Jayden666z/china-true-solar-time/actions/workflows/ci.yml/badge.svg)](https://github.com/Jayden666z/china-true-solar-time/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-B48A52.svg)](./LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-2E6B55.svg)](#)
[![Online Demo](https://img.shields.io/badge/在线体验-yuansign.cn-8A6232.svg)](https://yuansign.cn/tools/solar-time)

[English Documentation](./README.en.md) | **[免安装在线体验：在线真太阳时换算器 ↗](https://yuansign.cn/tools/solar-time)**

一个**零外部依赖**的真太阳时（True Solar Time）换算库与命令行工具，同时提供 **JavaScript / TypeScript（ESM + CJS + CLI）** 与 **Go** 双语言实现，内置 **382 个中国地级市/直辖市/港澳台及海外常用城市经度与时区**、**1986–1991 年中国大陆历史夏令时精确区间**、**均时差（Equation of Time）** 与 **传统十二时辰（含早/晚子时）** 自动对照。

适用于天文历法、干支历法、传统四柱八字排盘、节气研究、历史时间还原等开发场景。

---

## 核心特性

- **零依赖双语言实现**：同时提供 Node.js/Browser（ESM & CommonJS & TypeScript 类型）与标准 Go Package（`//go:embed` 内嵌城市库），JS 与 Go 计算结果精确到秒级完全一致。
- **内置 382 个城市经度与时区**：覆盖全国直辖市、地级市、省直辖县级市、港澳台及 19 个海外华人常用城市，支持模糊搜索，也支持自定义全球任意经度（`-180°` ~ `+180°`）与时区。
- **自动识别 1986–1991 年中国夏令时**：按国家历史公告精确到日/时（02:00 边界），自动还原标准钟表时间后再计算经度差与均时差。
- **完整透明的推导过程**：一次性输出原始钟表时间、夏令时偏移、经度时差、地方平太阳时、均时差（EoT）、总偏移量、真太阳时、是否跨日以及是否跨时辰。
- **传统十二时辰识别**：自动映射子丑寅卯辰巳午未申酉戌亥，明确区分**早子时（00:00–01:00）**与**晚子时（23:00–24:00）**。

---

## 在线体验

如果你不需要写代码、只想直接查某个出生时刻的真太阳时，可以使用基于本算法构建的免费无广告网页版：

👉 **[元象八字 · 在线真太阳时换算器](https://yuansign.cn/tools/solar-time)**

---

## 快速开始

### 1. 命令行工具（CLI）

```bash
# 直接通过 Node 运行（仓库内）
node bin/solar-time.js --date 1996-05-18 --time 12:00:00 --city 乌鲁木齐

# 示例输出：
# 地点:         乌鲁木齐市 (新疆) (经度 87.62°, 中央经线 120°)
# 原始钟表时间: 1996-05-18 12:00:00 (午时)
# 夏令时校正:   0m 0s (未启用)
# 经度时差:     -2h 9m 31s
# 地方平太阳时: 1996-05-18 09:50:29
# 均时差(EoT):  +3m 39s (年内第 139 天)
# 总偏移量:     -2h 5m 52s
# 真太阳时:     1996-05-18 09:54:08 (巳时 · 未跨日)
# 提示:         真太阳时校正后时辰/日期已发生变化 (午时 -> 巳时)

# 1988 年中国大陆夏令时自动识别
node bin/solar-time.js --date 1988-07-15 --time 09:20:00 --city 北京

# 输出 JSON（适合脚本管道集成）
node bin/solar-time.js --date 1998-08-20 --time 00:30:00 --city 成都 --json

# 搜索内置城市经度
node bin/solar-time.js --search 新疆
```

### 2. JavaScript / TypeScript

```js
import { calculateTrueSolarTime, isChinaSummerTime, findCity } from 'china-true-solar-time';

// 1) 传入城市名自动匹配经度、时区与中国历史夏令时
const result = calculateTrueSolarTime({
  year: 1998,
  month: 8,
  day: 20,
  hour: 0,
  minute: 30,
  second: 0,
  city: '成都'
});

console.log(result.trueSolar.formatted); // "1998-08-19 23:23:02"
console.log(result.dayShift);            // -1 (跨至前一日)
console.log(result.trueSolarShichen);    // { branch: '子', name: '晚子时', range: '23:00–24:00', isLateZi: true, isEarlyZi: false }

// 2) 自定义全球任意经度与时区
const custom = calculateTrueSolarTime({
  year: 2001,
  month: 10,
  day: 12,
  hour: 15,
  minute: 10,
  longitude: -118.24,
  timezoneOffsetHours: -8,
  applyDst: false
});

// 3) 单独检测是否处于 1986–1991 中国夏令时
isChinaSummerTime(1988, 7, 15, 9, 20); // true
findCity('乌鲁木齐');                   // { name: '乌鲁木齐市', region: '新疆', longitude: 87.62, timezone: 8, chinaMainland: true }
```

### 3. Go

```bash
go get github.com/Jayden666z/china-true-solar-time
```

```go
package main

import (
	"fmt"
	"time"

	solartime "github.com/Jayden666z/china-true-solar-time"
)

func main() {
	res, err := solartime.Calculate(solartime.Options{
		CivilTime: time.Date(1996, 5, 18, 12, 0, 0, 0, time.UTC),
		CityName:  "乌鲁木齐",
	})
	if err != nil {
		panic(err)
	}

	fmt.Println("真太阳时:", res.TrueSolar.Format("2006-01-02 15:04:05")) // 1996-05-18 09:54:08
	fmt.Println("时辰变化:", res.ClockShichen.Name, "->", res.TrueSolarShichen.Name)
}
```

---

## 算法原理

本库采用标准天文学三步法，所有中间结果均可复核：

1. **夏令时还原**：若处于夏令时期间（如 1986–1991 年中国大陆夏季），先将钟表时间减 60 分钟还原为常规标准时间。
2. **经度时差（地方平太阳时）**：
   $$\Delta T_{\text{lng}} = (\lambda - \lambda_0) \times 4\text{ 分钟}$$
   其中 $\lambda$ 为当地经度（东经为正、西经为负），$\lambda_0 = \text{UTC偏移小时} \times 15^\circ$（东八区北京时间为 $120^\circ\text{E}$）。
3. **均时差（Equation of Time）**：
   $$\text{EoT} = 9.87\sin(2B) - 7.53\cos(B) - 1.5\sin(B), \quad B = \frac{2\pi}{365}(N - 81)$$
   其中 $N$ 为 UTC 日期在当年中的第几天（1–366），范围约在 $-14$ 至 $+16$ 分钟之间。

### 内置 1986–1991 年中国大陆夏令时区间表

| 年份 | 开始时间（拨快 1 小时） | 结束时间（拨回 1 小时） |
| :--- | :--- | :--- |
| 1986 | 1986-05-04 02:00 | 1986-09-14 02:00 |
| 1987 | 1987-04-12 02:00 | 1987-09-13 02:00 |
| 1988 | 1988-04-17 02:00 | 1988-09-11 02:00 |
| 1989 | 1989-04-16 02:00 | 1989-09-17 02:00 |
| 1990 | 1990-04-15 02:00 | 1990-09-16 02:00 |
| 1991 | 1991-04-14 02:00 | 1991-09-15 02:00 |

---

## 运行测试

```bash
# JavaScript / CLI 测试（Node >= 18）
npm test

# Go 单元测试
go test -v ./...
```

---

## 相关项目与延伸阅读

本工具库抽取并开源自 **[元象八字（YuanSign）](https://yuansign.cn/)** —— 一款强调透明算法与传统典籍研习的四柱八字与历法学习应用（支持 iOS 与 Android，基础排盘永久免费）。

- [在线真太阳时换算器（免费无广告网页版）](https://yuansign.cn/tools/solar-time)
- [八字真太阳时是什么？出生时间需要校正吗](https://yuansign.cn/knowledge/solar-time.html)
- [八字为什么按节气换年换月？立春边界怎么查](https://yuansign.cn/knowledge/solar-terms.html)
- [元象八字官网与八字知识库](https://yuansign.cn/knowledge/)

---

## License

[MIT](./LICENSE)
