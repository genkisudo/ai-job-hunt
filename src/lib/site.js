import matches from '../data/matches.json';
import exported from '../data/finds.json';
import { expired, rank, NO_FILTER } from './feed.js';
import { loadFeed } from './finds.js';

const base = import.meta.env.BASE_URL.replace(/\/$/, '');
/** Address inside the site: works at the domain root and in a subfolder. */
export const to = (path) => base + path;
const feed = loadFeed(matches, exported);
export const { updated } = feed;
export const feedFinds = feed.finds;
/** Finds that are not too old, newest first. today is YYYY-MM-DD. */
export const current = (today) => rank(feed.finds.filter((f) => f.posted_at && !expired(f, today)), NO_FILTER);
