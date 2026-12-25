// The chat answer line in the page language (25.12.2026). The server writes fixed Hebrew lines (lib/chat.js replyLine,
// planReply and the fixed lines). Here they are read back by their known form and written again with t().
// A line of an unknown form is passed through t() as a whole, and stays Hebrew if it has no translation.
import { t, lang } from './i18n.js';

const ONE = /^יש! 🎉 מצאתי לכם מקום מאומת אחד (?:שמתאים (\S+) )?(.+)\.$/u;
const MANY = /^יש! 🎉 מצאתי לכם (\d+) מקומות מאומתים (?:שמתאימים (\S+) )?(.+)\. בואו נבחר:$/u;
const PLAN = /^🗓️ הנה תוכנית ליום (.+)\. אפשר להחליף כל מקום:$/u;

export function localReply(reply) {
  if (lang === 'he' || typeof reply !== 'string') return reply;
  let m = ONE.exec(reply);
  if (m) return t(m[1] ? 'יש! 🎉 מצאתי לכם מקום מאומת אחד שמתאים {what} {where}.' : 'יש! 🎉 מצאתי לכם מקום מאומת אחד {where}.', { what: t(m[1] ?? ''), where: t(m[2]) });
  m = MANY.exec(reply);
  if (m) return t(m[2] ? 'יש! 🎉 מצאתי לכם {n} מקומות מאומתים שמתאימים {what} {where}. בואו נבחר:' : 'יש! 🎉 מצאתי לכם {n} מקומות מאומתים {where}. בואו נבחר:', { n: Number(m[1]), what: t(m[2] ?? ''), where: t(m[3]) });
  m = PLAN.exec(reply);
  if (m) return t('🗓️ הנה תוכנית ליום {where}. אפשר להחליף כל מקום:', { where: t(m[1]) });
  return t(reply);
}
