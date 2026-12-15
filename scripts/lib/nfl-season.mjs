/* WHICH SEASON A DATE BELONGS TO. The NFL's year runs March to March, so the
   title game and the Tuesday after it, both in January, are last year's season.
   Taking the calendar year there asks for a season nobody has played, finds
   nothing to save and says so cleanly -- which is how week 17 would be lost.
   Same rule as nflSeasonYear() in public/app.js, and the same override:
   config.season is turned by hand in August, so no job starts a season, or
   goes looking for one, before the site does. */
import fs from 'fs';
export const calendarSeason = (d = new Date()) =>
  d.getUTCMonth() >= 2 ? d.getUTCFullYear() : d.getUTCFullYear() - 1;
export const configSeason = () =>
  Number((/^\s*season:\s*(\d{4})/m.exec(fs.readFileSync(new URL('../../public/config.js', import.meta.url), 'utf8')) || [])[1]) || 0;
export const nflSeasonYear = () => configSeason() || calendarSeason();
