package main

import (
	"encoding/json"
	"flag"
	"fmt"
	"os"
	"time"

	solartime "github.com/Jayden666z/china-true-solar-time"
)

func main() {
	dateStr := flag.String("date", "", "Gregorian date YYYY-MM-DD (default: today Beijing time)")
	timeStr := flag.String("time", "", "Clock time HH:MM:SS (default: now Beijing time)")
	city := flag.String("city", "", "Built-in city name (e.g. 乌鲁木齐, 成都, 洛杉矶)")
	lng := flag.Float64("lng", 999, "Custom longitude (-180..180)")
	tz := flag.Float64("tz", 999, "Standard timezone offset hours (-12..14)")
	asJSON := flag.Bool("json", false, "Output result as JSON")
	flag.Parse()

	nowBJ := time.Now().UTC().Add(8 * time.Hour)
	if *dateStr == "" {
		*dateStr = nowBJ.Format("2006-01-02")
	}
	if *timeStr == "" {
		*timeStr = nowBJ.Format("15:04:05")
	}
	layout := "2006-01-02 15:04:05"
	if len(*timeStr) == 5 {
		*timeStr += ":00"
	}
	civil, err := time.Parse(layout, *dateStr+" "+*timeStr)
	if err != nil {
		fmt.Fprintf(os.Stderr, "invalid date/time: %v\n", err)
		os.Exit(1)
	}

	opts := solartime.Options{CivilTime: civil, CityName: *city}
	if *lng != 999 {
		opts.Longitude = lng
	} else if *city == "" {
		opts.CityName = "北京市"
	}
	if *tz != 999 {
		opts.TimezoneOffsetHours = tz
	}

	res, err := solartime.Calculate(opts)
	if err != nil {
		fmt.Fprintf(os.Stderr, "error: %v\n", err)
		os.Exit(1)
	}

	if *asJSON {
		enc := json.NewEncoder(os.Stdout)
		enc.SetIndent("", "  ")
		_ = enc.Encode(res)
		return
	}

	fmt.Printf("原始钟表时间: %s (%s)\n", res.Civil.Format(layout), res.ClockShichen.Name)
	fmt.Printf("地方平太阳时: %s\n", res.MeanSolar.Format(layout))
	fmt.Printf("真太阳时:     %s (%s)\n", res.TrueSolar.Format(layout), res.TrueSolarShichen.Name)
}
