# Nepali Date Picker JS · Bikram Sambat (BS) ↔ Gregorian (AD)

An offline JavaScript date picker for Nepali and English dates. Type Devanagari or Latin digits, pick a day in an inline or popup calendar, or import the converter alone in Node.js. Both modes return the BS date, AD date, and whether the result is verified or projected.

![Pick Baisakh 2 in BS, switch to April 15 in AD, enter a Nepali date and preview a projected year](https://raw.githubusercontent.com/nischaljs/nepali-date-picker-js/v0.1.0/docs/media/demo.gif)

## Install and try it

From your app directory:

```sh
npm install nepali-date-picker-js
node --input-type=module -e "import { convertDate } from 'nepali-date-picker-js'; console.log(convertDate('२०८३-०१-०१', 'bs'))"
```

You should see `{ bs: '2083-01-01', ad: '2026-04-14', accuracy: 'verified' }`.

Use the main import for conversion in Node.js or a browser app. Import `/picker` to mount the calendar in a browser. Both imports include TypeScript declarations.

## Convert dates in JavaScript

```js
import { convertDate } from 'nepali-date-picker-js';

convertDate('२०८३-०१-०१', 'bs');
// { bs: '2083-01-01', ad: '2026-04-14', accuracy: 'verified' }

convertDate('2026-04-14', 'ad'); // returns the same pair
convertDate('3000-01-01', 'bs').accuracy; // 'projected'
```

## Add a Nepali date picker

Add `<div id="date"></div>` to your page. Run this in your bundled browser app after the element exists. With no options, the picker opens inline in BS mode and selects today in Kathmandu.

```js
import { mountPicker } from 'nepali-date-picker-js/picker';

const host = document.getElementById('date');
if (!host) throw new Error('Add <div id="date"></div> before mounting the picker.');

const picker = mountPicker(host, {
  value: '2026-04-14', // initial Gregorian date
  calendar: 'bs',      // 'bs' or 'ad'
  variant: 'popup',    // 'popup' or 'inline'
  onChange: ({ bs, ad, accuracy }) => console.log(bs, ad, accuracy)
});
```

Click a day, or type a date and press Enter. Switching calendars preserves the selected day. Edit the year field to browse any year. Read the committed date with `picker.getValue()` and remove the widget with `picker.destroy()`.

The initial `value` is always an AD date. To start from a BS date, pass `convertDate('2083-01-01', 'bs').ad` as the value. Use `picker.getValue()` for the initial selection; `onChange` runs when the user commits a different day.

## Year coverage and accuracy

- **Verified** covers BS 2081–2083. The month lengths and Gregorian anchors come from [sambat's reference data](https://github.com/rjach/sambat/blob/main/data/calendar.csv). Its [verification notes](https://rjach.github.io/sambat/explanation/calendar-data.html) identify the published panchangs.
- **Projected** covers all other integer years using a proleptic solar model. Supply the year as part of a string, with at least four digits and an optional minus sign. Year zero is supported. BigInt keeps the year and day counts exact even beyond the JavaScript Date range. Physical accuracy does not increase with numeric precision.
- The projection uses sidereal and anomalistic year constants and an epicycle correction from the traditional solar model in [Calendrical Calculations](https://github.com/EdReingold/calendar-code2/blob/main/calendar.l), modern sine functions, and the Nepal civil day containing the ingress. For Magh, an ingress after estimated Kathmandu sunset starts the month the following day ([Makar rule](https://ekantipur.com/printedition/2017/03/16/20170316075902.html), [sunset approximation](https://gml.noaa.gov/grad/solcalc/solareqns.PDF)). It assumes a fixed UTC+05:45 and applies the model in both directions in time. Historical and future projected dates can differ from published calendars. A verified boundary takes priority where the two modes meet.
- The projection matches all 36 published month starts in BS 2081–2083, including Magh 1, 2082 (January 15, 2026). Against the 101 additional years labeled consensus in the reference dataset, it matched 1,178 of 1,212 month starts. Those rows represent agreement between datasets and have a lower evidence level than a published panchang.
- This release provides civil dates. Panchang features such as tithi and festival times are outside its current API.

Run `npm test` to check the verified interval, projections, Gregorian leap years and conversions at extended years.
