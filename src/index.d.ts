export interface CityRecord {
  name: string;
  region: string;
  longitude: number;
  timezone: number;
  chinaMainland: boolean;
}

export interface ShichenInfo {
  branch: string;
  name: string;
  range: string;
  isLateZi: boolean;
  isEarlyZi: boolean;
}

export interface FormattedDateTime {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  date: string;
  time: string;
  formatted: string;
}

export interface CalculateOptions {
  year: number;
  month: number;
  day: number;
  hour?: number;
  minute?: number;
  second?: number;
  city?: string;
  longitude?: number;
  timezoneOffsetHours?: number;
  autoChinaDst?: boolean;
  applyDst?: boolean;
}

export interface TrueSolarTimeResult {
  city: CityRecord | null;
  longitude: number;
  timezoneOffsetHours: number;
  centralMeridian: number;
  dayOfYear: number;
  detectedChinaDst: boolean;
  dstApplied: boolean;
  dstOffsetMinutes: number;
  longitudeOffsetMinutes: number;
  equationOfTimeMinutes: number;
  solarOffsetSeconds: number;
  totalOffsetSeconds: number;
  totalOffsetMinutes: number;
  dayShift: number;
  shichenChanged: boolean;
  clockShichen: ShichenInfo;
  trueSolarShichen: ShichenInfo;
  civil: FormattedDateTime;
  standard: FormattedDateTime;
  meanSolar: FormattedDateTime;
  trueSolar: FormattedDateTime;
}

export declare const CHINA_DST_RANGES: Readonly<Record<number, readonly [number, number, number, number]>>;
export declare const SHICHEN_LIST: ReadonlyArray<Readonly<{ branch: string; name: string; range: string }>>;
export declare const cities: CityRecord[];

export declare function isChinaSummerTime(
  year: number,
  month: number,
  day: number,
  hour?: number,
  minute?: number,
  second?: number
): boolean;

export declare function getShichen(hour: number): ShichenInfo;
export declare function equationOfTimeMinutes(dayOfYear: number): number;
export declare function findCity(query: string): CityRecord | null;
export declare function searchCities(query: string, limit?: number): CityRecord[];
export declare function calculateTrueSolarTime(options: CalculateOptions): TrueSolarTimeResult;
