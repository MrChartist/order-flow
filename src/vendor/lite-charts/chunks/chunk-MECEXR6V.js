/*! Chartist Lite 0.1.0 | Apache-2.0 | https://github.com/MrChartist/Lite_Charts */

// src/core/zone.ts
var MINUTE_MS = 6e4;
var DAY_MS = 864e5;
var BLOCK_HOURS = 4096;
var SAMPLE_HOURS = 168;
var tables = /* @__PURE__ */ new Map();
function isValidTimeZone(tz) {
  if (tz === "UTC") return true;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}
function localTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}
function tableFor(tz) {
  let t = tables.get(tz);
  if (!t) {
    const fixed = tz === "UTC" || tz === "Etc/UTC" || tz === "GMT" ? 0 : NaN;
    t = {
      tz,
      fixed,
      blocks: /* @__PURE__ */ new Map(),
      runFrom: 0,
      runTo: -1,
      runOffset: 0,
      fmt: Number.isNaN(fixed) ? new Intl.DateTimeFormat("en-US", {
        timeZone: tz,
        hourCycle: "h23",
        year: "numeric",
        month: "numeric",
        day: "numeric",
        hour: "numeric",
        minute: "numeric",
        second: "numeric"
      }) : null
    };
    tables.set(tz, t);
  }
  return t;
}
function intlOffsetAtMinute(t, minute) {
  const start = minute * MINUTE_MS;
  let year = 1970, month = 1, day = 1, h = 0, m = 0, s = 0;
  for (const part of t.fmt.formatToParts(start)) {
    const v = Number(part.value);
    switch (part.type) {
      case "year":
        year = v;
        break;
      case "month":
        month = v;
        break;
      case "day":
        day = v;
        break;
      case "hour":
        h = v;
        break;
      case "minute":
        m = v;
        break;
      case "second":
        s = v;
        break;
      default:
        break;
    }
  }
  return Date.UTC(year, month - 1, day, h, m, s) - start;
}
var intlOffsetAtHour = (t, hour) => intlOffsetAtMinute(t, hour * 60);
function buildBlock(t, block) {
  const first = block * BLOCK_HOURS;
  const last = first + BLOCK_HOURS - 1;
  const starts = [first * 60];
  const offsets = [intlOffsetAtHour(t, first)];
  let lo = first;
  let loOff = offsets[0];
  for (let probe = Math.min(last, first + SAMPLE_HOURS); ; probe = Math.min(last, probe + SAMPLE_HOURS)) {
    const probeOff = intlOffsetAtHour(t, probe);
    while (loOff !== probeOff) {
      let l = lo;
      let r = probe;
      while (r - l > 1) {
        const mid = Math.floor((l + r) / 2);
        if (intlOffsetAtHour(t, mid) === loOff) l = mid;
        else r = mid;
      }
      let ml = l * 60;
      let mr = r * 60;
      while (mr - ml > 1) {
        const mid = Math.floor((ml + mr) / 2);
        if (intlOffsetAtMinute(t, mid) === loOff) ml = mid;
        else mr = mid;
      }
      lo = r;
      loOff = intlOffsetAtHour(t, r);
      starts.push(mr);
      offsets.push(intlOffsetAtMinute(t, mr));
      if (offsets[offsets.length - 1] !== loOff) {
        starts.push(r * 60);
        offsets.push(loOff);
      }
    }
    lo = probe;
    loOff = probeOff;
    if (probe === last) break;
  }
  return { starts, offsets };
}
function zoneOffsetMs(tz, epochMs) {
  const t = tableFor(tz);
  if (!Number.isNaN(t.fixed)) return t.fixed;
  const minute = Math.floor(epochMs / MINUTE_MS);
  if (minute >= t.runFrom && minute < t.runTo) return t.runOffset;
  if (!Number.isFinite(minute)) return 0;
  const b = Math.floor(minute / 60 / BLOCK_HOURS);
  let block = t.blocks.get(b);
  if (!block) {
    try {
      block = buildBlock(t, b);
    } catch {
      return 0;
    }
    t.blocks.set(b, block);
  }
  const { starts, offsets } = block;
  let k = starts.length - 1;
  while (k > 0 && starts[k] > minute) k--;
  t.runFrom = starts[k];
  t.runTo = k + 1 < starts.length ? starts[k + 1] : (b + 1) * BLOCK_HOURS * 60;
  t.runOffset = offsets[k];
  return offsets[k];
}
function zoneDayNumber(tz, epochMs) {
  return Math.floor((epochMs + zoneOffsetMs(tz, epochMs)) / DAY_MS);
}
function zoneMinuteOfDay(tz, epochMs) {
  const shifted = epochMs + zoneOffsetMs(tz, epochMs);
  return Math.floor((shifted - Math.floor(shifted / DAY_MS) * DAY_MS) / MINUTE_MS);
}
function daysFromCivil(year, month, day) {
  const y = month <= 2 ? year - 1 : year;
  const era = Math.floor(y / 400);
  const yoe = y - era * 400;
  const doy = Math.floor((153 * (month + (month > 2 ? -3 : 9)) + 2) / 5) + day - 1;
  return era * 146097 + yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy - 719468;
}
function civilKeyFromDays(dayNum) {
  const z = dayNum + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const day = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const month = mp < 10 ? mp + 3 : mp - 9;
  const year = yoe + era * 400 + (month <= 2 ? 1 : 0);
  return year * 1e4 + month * 100 + day;
}
function weekdayOfDay(dayNum) {
  return ((dayNum + 4) % 7 + 7) % 7;
}
function weekKeyOfDay(dayNum) {
  return dayNum - (weekdayOfDay(dayNum) + 6) % 7;
}

// src/core/time.ts
var DAY_S = 86400;
var DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
function isBusinessDayInput(time) {
  return typeof time !== "number";
}
function timeToSeconds(time) {
  if (typeof time === "number") {
    if (!Number.isFinite(time)) throw new TypeError(`Chartist Lite: time must be a finite number of seconds, got ${String(time)}`);
    return time;
  }
  if (typeof time === "string") {
    const m = DATE_RE.exec(time);
    if (!m) throw new TypeError(`Chartist Lite: a time string must be YYYY-MM-DD, got "${time}"`);
    return businessDayToSeconds({ year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) });
  }
  if (time && typeof time === "object") return businessDayToSeconds(time);
  throw new TypeError(`Chartist Lite: unsupported time value ${String(time)}`);
}
function businessDayToSeconds(d) {
  const { year, month, day } = d;
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day) || month < 1 || month > 12 || day < 1 || day > 31) {
    throw new TypeError(`Chartist Lite: invalid business day ${JSON.stringify(d)}`);
  }
  const days = daysFromCivil(year, month, day);
  if (civilKeyFromDays(days) !== year * 1e4 + month * 100 + day) {
    throw new TypeError(`Chartist Lite: ${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")} is not a real date`);
  }
  return days * DAY_S;
}
function inferTimeKind(times, count, ordinal = false) {
  const gaps = [];
  for (let i = Math.max(1, count - 256); i < count; i++) {
    const g = times[i] - times[i - 1];
    if (g > 0) gaps.push(g);
  }
  if (!gaps.length) return "daily";
  gaps.sort((a, b) => a - b);
  const median = gaps[ordinal ? 0 : gaps.length >> 1];
  if (median < DAY_S * 0.9) return "intraday";
  if (median < DAY_S * 5) return "daily";
  if (median < DAY_S * 20) return "weekly";
  if (median < DAY_S * 200) return "monthly";
  return "yearly";
}
function copyTime(time) {
  return typeof time === "object" && time !== null ? { year: time.year, month: time.month, day: time.day } : time;
}

export {
  isValidTimeZone,
  localTimeZone,
  zoneOffsetMs,
  zoneDayNumber,
  zoneMinuteOfDay,
  daysFromCivil,
  civilKeyFromDays,
  weekdayOfDay,
  weekKeyOfDay,
  isBusinessDayInput,
  timeToSeconds,
  inferTimeKind,
  copyTime
};
