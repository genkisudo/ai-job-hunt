import feed from '../data/matches.json';
import { expired, rank, NO_FILTER } from './feed.js';

const base = import.meta.env.BASE_URL.replace(/\/$/, '');
/** Address inside the site: works at the domain root and in a subfolder. */
export const to = (path) => base + path;
export const { updated } = feed;
/** Finds that are not too old, newest first. today is YYYY-MM-DD. */
export const current = (today) => rank(feed.finds.filter((f) => !expired(f, today)), NO_FILTER);
