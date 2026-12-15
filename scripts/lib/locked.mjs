/* A season locked by archive-season.mjs is finished with: its files are the
   record, and no other job writes to them again. */
import fs from 'fs';
export const isLocked = season => {
  try { return JSON.parse(fs.readFileSync(new URL(`../../public/data/record-${season}.json`, import.meta.url), 'utf8')).locked === true; }
  catch { return false; }
};
