/* Is there still work to do on the season the site is on? Once its record is
   locked (archive-season.mjs) the answer is no, and the weekly jobs stand down
   until config.season is turned. Prints a line for $GITHUB_OUTPUT. */
import { nflSeasonYear } from './lib/nfl-season.mjs';
import { isLocked } from './lib/locked.mjs';
console.log(`open=${isLocked(nflSeasonYear()) ? 'no' : 'yes'}`);
