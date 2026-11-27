// Floor division is essential for years before both calendar epochs.
export function floorDiv(a, b) {
  const quotient = a / b;
  return a % b < 0n ? quotient - 1n : quotient;
}

function mod(a, b) {
  return a - floorDiv(a, b) * b;
}

// March-based 400-year eras, following Howard Hinnant's civil date algorithms.
// Day zero is Gregorian 1970-01-01. No Date or millisecond timestamp is needed.
export function gregorianDay(year, month, day) {
  const y = month <= 2 ? year - 1n : year;
  const era = floorDiv(y, 400n);
  const withinEra = mod(y, 400n);
  const marchMonth = BigInt(month > 2 ? month - 3 : month + 9);
  const withinYear = (153n * marchMonth + 2n) / 5n + BigInt(day - 1);
  return era * 146097n + withinEra * 365n + withinEra / 4n - withinEra / 100n + withinYear - 719468n;
}

export function gregorianParts(day) {
  const z = day + 719468n;
  const era = floorDiv(z, 146097n);
  const d = mod(z, 146097n);
  const y = (d - d/1460n + d/36524n - d/146096n) / 365n;
  const doy = d - (365n*y + y/4n - y/100n);
  const m = (5n*doy + 2n)/153n;
  const month = Number(m < 10n ? m+3n : m-9n);
  return [400n*era + y + (month <= 2 ? 1n : 0n), month, Number(doy - (153n*m+2n)/5n + 1n)];
}

// Traditional true-Sun epicycle model, using modern trig in place of sine tables.
// See README for the epoch, Nepal-day convention, and limits of this projection.
const yearNumerator = 394479457n;
const yearDenominator = 1080000n;
const siderealYear = Number(yearNumerator) / Number(yearDenominator);
const anomalyCycles = 4320000000n;
const anomalisticYear = 1577917828000 / (4320000000 - 387);
const epoch = -1852122n; // 3102 BCE Feb 18 Julian, in days relative to 1970.
export function estimateBsYear(day) {
  return floorDiv((day-epoch)*yearDenominator,yearNumerator) - 3044n;
}
// NOAA's seasonal approximation, evaluated for Kathmandu at local noon.
function kathmanduSunset(day) {
  const [year] = gregorianParts(day);
  const january = gregorianDay(year, 1, 1);
  const yearLength = Number(gregorianDay(year + 1n, 1, 1) - january);
  const angle = 2 * Math.PI * Number(day - january) / yearLength;
  const { sin, cos, tan, acos, PI } = Math;
  const equationMinutes = 229.18 * (0.000075 + 0.001868*cos(angle)
    - 0.032077*sin(angle) - 0.014615*cos(2*angle) - 0.040849*sin(2*angle));
  const declination = 0.006918 - 0.399912*cos(angle) + 0.070257*sin(angle)
    - 0.006758*cos(2*angle) + 0.000907*sin(2*angle)
    - 0.002697*cos(3*angle) + 0.001480*sin(3*angle);
  const radians = PI / 180;
  const latitude = 27.7172 * radians;
  const hourAngle = acos(cos(90.833*radians)/(cos(latitude)*cos(declination))
    - tan(latitude)*tan(declination)) / radians;
  const noonMinutes = 720 - 4*85.3240 - equationMinutes + 345;
  return (noonMinutes + 4*hourAngle) / 1440;
}

export function projectedStart(year, month) {
  const kali = year + 3044n;
  const meanNumerator = (12n*kali + BigInt(month-1))*yearNumerator;
  const denominator = 12n*yearDenominator;
  const whole = floorDiv(meanNumerator, denominator);
  const fraction = Number(mod(meanNumerator,denominator)) / Number(denominator);
  const phase = Number(mod(-(1955880000n+kali)*387n,anomalyCycles))/Number(anomalyCycles);
  const monthOffset = (month-1)*siderealYear/12;
  let correction = 0;
  for (let i=0; i<10; i++) {
    const sine = Math.sin(2*Math.PI*(phase + (monthOffset+correction)/anomalisticYear));
    const equation = Math.asin(sine*(14/360)*(1-Math.abs(sine)/42));
    correction = siderealYear*equation/(2*Math.PI);
  }
  // Ujjain mean local time (75°46′ E) to the fixed Nepal offset UTC+05:45.
  const localOffset = (5.75 - (75+46/60)/15)/24;
  const localTime = fraction + correction + localOffset;
  const dayOffset = Math.floor(localTime);
  const day = epoch + whole + BigInt(dayOffset);
  if (month === 10 && localTime - dayOffset > kathmanduSunset(day)) return day + 1n;
  return day;
}
