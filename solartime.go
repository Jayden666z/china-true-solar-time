// Package solartime provides zero-dependency True Solar Time (真太阳时) calculations
// including longitude offset, Equation of Time (均时差), China 1986–1991 DST rules,
// 380+ built-in cities, and Traditional Chinese 12 Shichen (十二时辰) mapping.
//
// Live web demo: https://yuansign.cn/tools/solar-time
package solartime

import (
	_ "embed"
	"encoding/json"
	"errors"
	"fmt"
	"math"
	"strings"
	"sync"
	"time"
)

//go:embed data/cities.json
var citiesJSON []byte

// City represents a built-in city longitude and standard timezone record.
type City struct {
	Name          string  `json:"name"`
	Region        string  `json:"region"`
	Longitude     float64 `json:"longitude"`
	Timezone      float64 `json:"timezone"`
	ChinaMainland bool    `json:"chinaMainland"`
}

// Shichen represents one of the traditional 12 two-hour periods (十二时辰).
type Shichen struct {
	Branch    string `json:"branch"`
	Name      string `json:"name"`
	Range     string `json:"range"`
	IsLateZi  bool   `json:"isLateZi"`
	IsEarlyZi bool   `json:"isEarlyZi"`
}

// Options configures a True Solar Time calculation.
type Options struct {
	// CivilTime is the wall-clock date/time as recorded (Y/M/D/H/M/S components are used directly,
	// regardless of the time.Location attached to CivilTime).
	CivilTime time.Time
	// CityName optionally resolves Longitude, TimezoneOffsetHours and ChinaMainland automatically.
	CityName string
	// Longitude in degrees (East positive, West negative, -180..180). Required if CityName is empty.
	Longitude *float64
	// TimezoneOffsetHours is the standard timezone offset in hours (default 8 for Beijing Time, or city default).
	TimezoneOffsetHours *float64
	// AutoChinaDST automatically subtracts 1 hour for China mainland dates falling in 1986–1991 DST windows.
	// When nil, defaults to true.
	AutoChinaDST *bool
	// ApplyDST explicitly overrides whether to subtract 1 hour for DST.
	ApplyDST *bool
}

// Result contains the full transparent breakdown of a True Solar Time calculation.
type Result struct {
	City                   *City     `json:"city,omitempty"`
	Longitude              float64   `json:"longitude"`
	TimezoneOffsetHours    float64   `json:"timezoneOffsetHours"`
	CentralMeridian        float64   `json:"centralMeridian"`
	DayOfYear              int       `json:"dayOfYear"`
	DetectedChinaDST       bool      `json:"detectedChinaDst"`
	DSTApplied             bool      `json:"dstApplied"`
	DSTOffsetMinutes       int       `json:"dstOffsetMinutes"`
	LongitudeOffsetMinutes float64   `json:"longitudeOffsetMinutes"`
	EquationOfTimeMinutes  float64   `json:"equationOfTimeMinutes"`
	SolarOffsetSeconds     int       `json:"solarOffsetSeconds"`
	TotalOffsetSeconds     int       `json:"totalOffsetSeconds"`
	DayShift               int       `json:"dayShift"`
	ShichenChanged         bool      `json:"shichenChanged"`
	ClockShichen           Shichen   `json:"clockShichen"`
	TrueSolarShichen       Shichen   `json:"trueSolarShichen"`
	Civil                  time.Time `json:"civil"`
	Standard               time.Time `json:"standard"`
	MeanSolar              time.Time `json:"meanSolar"`
	TrueSolar              time.Time `json:"trueSolar"`
}

var chinaDSTRanges = map[int][4]int{
	1986: {5, 4, 9, 14},
	1987: {4, 12, 9, 13},
	1988: {4, 17, 9, 11},
	1989: {4, 16, 9, 17},
	1990: {4, 15, 9, 16},
	1991: {4, 14, 9, 15},
}

var shichenTable = [12]Shichen{
	{Branch: "子", Name: "子时", Range: "23:00–01:00"},
	{Branch: "丑", Name: "丑时", Range: "01:00–03:00"},
	{Branch: "寅", Name: "寅时", Range: "03:00–05:00"},
	{Branch: "卯", Name: "卯时", Range: "05:00–07:00"},
	{Branch: "辰", Name: "辰时", Range: "07:00–09:00"},
	{Branch: "巳", Name: "巳时", Range: "09:00–11:00"},
	{Branch: "午", Name: "午时", Range: "11:00–13:00"},
	{Branch: "未", Name: "未时", Range: "13:00–15:00"},
	{Branch: "申", Name: "申时", Range: "15:00–17:00"},
	{Branch: "酉", Name: "酉时", Range: "17:00–19:00"},
	{Branch: "戌", Name: "戌时", Range: "19:00–21:00"},
	{Branch: "亥", Name: "亥时", Range: "21:00–23:00"},
}

var (
	citiesOnce sync.Once
	citiesData []City
)

// Cities returns a copy of the built-in city list.
func Cities() []City {
	citiesOnce.Do(func() {
		_ = json.Unmarshal(citiesJSON, &citiesData)
	})
	out := make([]City, len(citiesData))
	copy(out, citiesData)
	return out
}

// FindCity searches the built-in city list by name (exact > prefix > substring).
func FindCity(query string) *City {
	q := strings.ToLower(strings.TrimSpace(query))
	if q == "" {
		return nil
	}
	list := Cities()
	for i := range list {
		name := strings.ToLower(list[i].Name)
		trimmed := strings.TrimRight(name, "市县区")
		if name == q || trimmed == q {
			c := list[i]
			return &c
		}
	}
	for i := range list {
		if strings.HasPrefix(strings.ToLower(list[i].Name), q) {
			c := list[i]
			return &c
		}
	}
	for i := range list {
		if strings.Contains(strings.ToLower(list[i].Name), q) || strings.Contains(strings.ToLower(list[i].Region), q) {
			c := list[i]
			return &c
		}
	}
	return nil
}

// IsChinaSummerTime reports whether the wall-clock time falls within China mainland's 1986–1991 DST periods.
func IsChinaSummerTime(clock time.Time) bool {
	bounds, ok := chinaDSTRanges[clock.Year()]
	if !ok {
		return false
	}
	c := time.Date(clock.Year(), clock.Month(), clock.Day(), clock.Hour(), clock.Minute(), clock.Second(), 0, time.UTC)
	start := time.Date(clock.Year(), time.Month(bounds[0]), bounds[1], 2, 0, 0, 0, time.UTC)
	end := time.Date(clock.Year(), time.Month(bounds[2]), bounds[3], 2, 0, 0, 0, time.UTC)
	return !c.Before(start) && c.Before(end)
}

// GetShichen returns the traditional Chinese Shichen for the given hour (0–23),
// distinguishing Early Zi (00:00–01:00) and Late Zi (23:00–24:00).
func GetShichen(hour int) Shichen {
	h := ((hour % 24) + 24) % 24
	if h == 23 {
		return Shichen{Branch: "子", Name: "晚子时", Range: "23:00–24:00", IsLateZi: true}
	}
	if h == 0 {
		return Shichen{Branch: "子", Name: "早子时", Range: "00:00–01:00", IsEarlyZi: true}
	}
	return shichenTable[((h+1)/2)%12]
}

// EquationOfTimeMinutes computes the Equation of Time (in minutes) for a 1-indexed day of year.
func EquationOfTimeMinutes(dayOfYear int) float64 {
	b := (2 * math.Pi / 365.0) * float64(dayOfYear-81)
	return 9.87*math.Sin(2*b) - 7.53*math.Cos(b) - 1.5*math.Sin(b)
}

// Calculate computes Mean Solar Time and True Solar Time from the provided options.
func Calculate(opts Options) (*Result, error) {
	if opts.CivilTime.IsZero() {
		return nil, errors.New("CivilTime must be provided")
	}

	var city *City
	if strings.TrimSpace(opts.CityName) != "" {
		city = FindCity(opts.CityName)
		if city == nil && opts.Longitude == nil {
			return nil, fmt.Errorf("city not found: %s", opts.CityName)
		}
	}

	var lng float64
	if opts.Longitude != nil {
		lng = *opts.Longitude
	} else if city != nil {
		lng = city.Longitude
	} else {
		return nil, errors.New("either CityName or Longitude must be provided")
	}
	if math.IsNaN(lng) || math.IsInf(lng, 0) || lng < -180 || lng > 180 {
		return nil, errors.New("longitude must be between -180 and 180")
	}

	tz := 8.0
	if opts.TimezoneOffsetHours != nil {
		tz = *opts.TimezoneOffsetHours
	} else if city != nil {
		tz = city.Timezone
	}
	if math.IsNaN(tz) || math.IsInf(tz, 0) || tz < -12 || tz > 14 {
		return nil, errors.New("timezone offset must be between -12 and 14")
	}

	civil := time.Date(
		opts.CivilTime.Year(), opts.CivilTime.Month(), opts.CivilTime.Day(),
		opts.CivilTime.Hour(), opts.CivilTime.Minute(), opts.CivilTime.Second(),
		0, time.UTC,
	)

	isMainland := tz == 8
	if city != nil {
		isMainland = city.ChinaMainland
	}
	detectedDST := isMainland && tz == 8 && IsChinaSummerTime(civil)
	autoDST := true
	if opts.AutoChinaDST != nil {
		autoDST = *opts.AutoChinaDST
	}
	dstApplied := autoDST && detectedDST
	if opts.ApplyDST != nil {
		dstApplied = *opts.ApplyDST
	}

	dstOffsetMin := 0
	standard := civil
	if dstApplied {
		dstOffsetMin = -60
		standard = civil.Add(-time.Hour)
	}

	utcClock := standard.Add(-time.Duration(tz * float64(time.Hour)))
	yearStart := time.Date(utcClock.Year(), 1, 1, 0, 0, 0, 0, time.UTC)
	dayOfYear := int(utcClock.Sub(yearStart)/(24*time.Hour)) + 1

	centralMeridian := tz * 15.0
	lngDiffMin := (lng - centralMeridian) * 4.0
	eotMin := EquationOfTimeMinutes(dayOfYear)

	meanSolar := standard.Add(time.Duration(math.Round(lngDiffMin*60)) * time.Second)
	solarOffsetSec := int(math.Round((lngDiffMin + eotMin) * 60))
	trueSolar := standard.Add(time.Duration(solarOffsetSec) * time.Second)
	totalOffsetSec := dstOffsetMin*60 + solarOffsetSec

	civilDay := time.Date(civil.Year(), civil.Month(), civil.Day(), 0, 0, 0, 0, time.UTC)
	solarDay := time.Date(trueSolar.Year(), trueSolar.Month(), trueSolar.Day(), 0, 0, 0, 0, time.UTC)
	dayShift := int(solarDay.Sub(civilDay) / (24 * time.Hour))

	clockSC := GetShichen(civil.Hour())
	solarSC := GetShichen(trueSolar.Hour())

	return &Result{
		City:                   city,
		Longitude:              lng,
		TimezoneOffsetHours:    tz,
		CentralMeridian:        centralMeridian,
		DayOfYear:              dayOfYear,
		DetectedChinaDST:       detectedDST,
		DSTApplied:             dstApplied,
		DSTOffsetMinutes:       dstOffsetMin,
		LongitudeOffsetMinutes: lngDiffMin,
		EquationOfTimeMinutes:  eotMin,
		SolarOffsetSeconds:     solarOffsetSec,
		TotalOffsetSeconds:     totalOffsetSec,
		DayShift:               dayShift,
		ShichenChanged:         clockSC.Name != solarSC.Name || dayShift != 0,
		ClockShichen:           clockSC,
		TrueSolarShichen:       solarSC,
		Civil:                  civil,
		Standard:               standard,
		MeanSolar:              meanSolar,
		TrueSolar:              trueSolar,
	}, nil
}
