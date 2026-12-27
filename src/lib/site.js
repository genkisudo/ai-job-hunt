import firms from '../data/firms.json';
import skills from '../data/skills.json';
import sample from '../data/sample-resume.json';
import { findSkills } from './match.js';

export { firms, skills, sample };
export const sampleSkills = findSkills(sample.text, skills);

const base = import.meta.env.BASE_URL.replace(/\/$/, '');
/** Address inside the site: works at the domain root and in a subfolder. */
export const to = (path) => base + path;
export const firmUrl = (firm) => to(`/firms/${firm.slug}/`);
