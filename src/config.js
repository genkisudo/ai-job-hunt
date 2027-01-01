// Links that only the owner of the site can provide.

// Where people ask to change or remove a card about them.
export const contactUrl = 'https://github.com/genkisudo/ai-job-hunt/issues';

// PILOT. The short application form: X handle, role, top 2–3 skills, job/contract/gig.
// While this is empty, "Apply for a free pilot call" opens the owner's X profile instead.
export const ownerXUrl = 'https://x.com/genki_sudo132';
export const pilotFormUrl = '';
export const pilotHref = pilotFormUrl || ownerXUrl;

// ALERTS. While a value is empty, its control on the page is switched off and says so.
// Telegram: the address of the bot, for example https://t.me/your_bot
export const telegramUrl = '';
// Email: the address that a form of your email service posts to (Kit, Buttondown and others),
// and the name that the service gives to the email field.
export const emailFormUrl = '';
export const emailField = 'email_address';

// REFERRAL LINKS for the AI training section, by platform id from src/data/training.json.
// While a link is empty, the button opens the platform's own site and no referral note is shown.
export const referrals = {
  mercor: '',
  micro1: '',
  afterquery: '',
  alignerr: '',
  outlier: '',
};
