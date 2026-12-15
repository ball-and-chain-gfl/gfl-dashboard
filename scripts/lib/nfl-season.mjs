/* WHICH SEASON A DATE BELONGS TO. The NFL's year runs March to March, so the
   title game and the Tuesday after it, both in January, are last year's season.
   Taking the calendar year there asks for a season nobody has played, finds
   nothing to save and says so cleanly -- which is how week 17 would be lost.
   Same rule as nflSeasonYear() in public/app.js. */
export const nflSeasonYear = (d = new Date()) =>
  d.getUTCMonth() >= 2 ? d.getUTCFullYear() : d.getUTCFullYear() - 1;
