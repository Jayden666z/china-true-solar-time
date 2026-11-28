package solartime

import (
	"testing"
	"time"
)

func TestCitiesAndFindCity(t *testing.T) {
	list := Cities()
	if len(list) < 380 {
		t.Fatalf("expected >= 380 cities, got %d", len(list))
	}
	if c := FindCity("乌鲁木齐"); c == nil || c.Name != "乌鲁木齐市" {
		t.Fatalf("unexpected FindCity(乌鲁木齐): %+v", c)
	}
	if c := FindCity("洛杉矶"); c == nil || c.Timezone != -8 {
		t.Fatalf("unexpected FindCity(洛杉矶): %+v", c)
	}
}

func TestIsChinaSummerTime(t *testing.T) {
	cases := []struct {
		t    time.Time
		want bool
	}{
		{time.Date(1986, 5, 4, 1, 59, 59, 0, time.UTC), false},
		{time.Date(1986, 5, 4, 2, 0, 0, 0, time.UTC), true},
		{time.Date(1986, 9, 14, 1, 59, 59, 0, time.UTC), true},
		{time.Date(1986, 9, 14, 2, 0, 0, 0, time.UTC), false},
		{time.Date(1988, 7, 15, 9, 20, 0, 0, time.UTC), true},
		{time.Date(1992, 7, 15, 9, 20, 0, 0, time.UTC), false},
	}
	for _, tc := range cases {
		if got := IsChinaSummerTime(tc.t); got != tc.want {
			t.Fatalf("IsChinaSummerTime(%v) = %v, want %v", tc.t, got, tc.want)
		}
	}
}

func TestCalculateMatchesJSVectors(t *testing.T) {
	// Vector 1: Urumqi 1996-05-18 12:00:00 -> 1996-05-18 09:54:08
	res, err := Calculate(Options{
		CivilTime: time.Date(1996, 5, 18, 12, 0, 0, 0, time.UTC),
		CityName:  "乌鲁木齐",
	})
	if err != nil {
		t.Fatalf("Calculate Urumqi failed: %v", err)
	}
	if got := res.TrueSolar.Format("2006-01-02 15:04:05"); got != "1996-05-18 09:54:08" {
		t.Fatalf("Urumqi TrueSolar = %s, want 1996-05-18 09:54:08", got)
	}
	if !res.ShichenChanged || res.TrueSolarShichen.Name != "巳时" {
		t.Fatalf("unexpected shichen: %+v", res.TrueSolarShichen)
	}

	// Vector 2: Chengdu cross-day 1998-08-20 00:30:00 -> 1998-08-19 23:23:02
	res2, err := Calculate(Options{
		CivilTime: time.Date(1998, 8, 20, 0, 30, 0, 0, time.UTC),
		CityName:  "成都",
	})
	if err != nil {
		t.Fatalf("Calculate Chengdu failed: %v", err)
	}
	if got := res2.TrueSolar.Format("2006-01-02 15:04:05"); got != "1998-08-19 23:23:02" {
		t.Fatalf("Chengdu TrueSolar = %s, want 1998-08-19 23:23:02", got)
	}
	if res2.DayShift != -1 || !res2.TrueSolarShichen.IsLateZi {
		t.Fatalf("expected dayShift=-1 and LateZi, got dayShift=%d shichen=%+v", res2.DayShift, res2.TrueSolarShichen)
	}

	// Vector 3: 1988 Beijing DST
	res3, err := Calculate(Options{
		CivilTime: time.Date(1988, 7, 15, 9, 20, 0, 0, time.UTC),
		CityName:  "北京",
	})
	if err != nil {
		t.Fatalf("Calculate Beijing DST failed: %v", err)
	}
	if !res3.DetectedChinaDST || !res3.DSTApplied || res3.DSTOffsetMinutes != -60 {
		t.Fatalf("expected China DST applied, got %+v", res3)
	}
}
