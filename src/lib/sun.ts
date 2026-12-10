// Sunrise from the standard sunrise equation, accurate to about a minute,
// which is all a caption needs. https://en.wikipedia.org/wiki/Sunrise_equation

export const CAPE_SPEAR = { lat: 47.5237, lng: -52.6195 };
export const ST_JOHNS_TZ = "America/St_Johns";

const rad = Math.PI / 180;
const DAY_MS = 86400000;
const J2000 = 2451545;

function toJulian(ms: number) {
  return ms / DAY_MS + 2440587.5;
}

function fromJulian(jd: number) {
  return new Date((jd - 2440587.5) * DAY_MS);
}

// Sunrise on the calendar day that contains `at`, at the given place.
export function sunrise(at: Date, lat: number, lng: number): Date | null {
  const n = Math.round(toJulian(at.getTime()) - J2000 + 0.0008);
  const meanSolarNoon = n - lng / 360;
  const m = (357.5291 + 0.98560028 * meanSolarNoon) % 360;
  const c =
    1.9148 * Math.sin(m * rad) +
    0.02 * Math.sin(2 * m * rad) +
    0.0003 * Math.sin(3 * m * rad);
  const lambda = (m + c + 180 + 102.9372) % 360;
  const transit =
    J2000 +
    meanSolarNoon +
    0.0053 * Math.sin(m * rad) -
    0.0069 * Math.sin(2 * lambda * rad);
  const sinDecl = Math.sin(lambda * rad) * Math.sin(23.4397 * rad);
  const cosDecl = Math.cos(Math.asin(sinDecl));
  const cosHour =
    (Math.sin(-0.833 * rad) - Math.sin(lat * rad) * sinDecl) /
    (Math.cos(lat * rad) * cosDecl);
  if (cosHour < -1 || cosHour > 1) return null;
  const hour = Math.acos(cosHour) / rad;
  return fromJulian(transit - hour / 360);
}

const clock = new Intl.DateTimeFormat("en-CA", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: ST_JOHNS_TZ,
});

export function formatStJohnsTime(date: Date) {
  return clock.format(date);
}

// Noon today in St. John's, so the sunrise lookup lands on the local date.
function localNoon(now: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: ST_JOHNS_TZ,
  }).format(now);
  return new Date(`${parts}T15:00:00Z`);
}

export function capeSpearSunriseToday(now = new Date()) {
  const rise = sunrise(localNoon(now), CAPE_SPEAR.lat, CAPE_SPEAR.lng);
  return rise ? formatStJohnsTime(rise) : null;
}
