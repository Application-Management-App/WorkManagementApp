/**
 * Reminders: which applications need attention now (R2).
 * A pure function: it only calculates from the data it gets, so it is easy
 * to test and to explain. How many days before or after is the user's
 * choice in Settings (FR2.1, FR2.6); these are the defaults.
 */

/**
 * Default reminder settings, used until the user saves their own:
 * - deadline: a deadline reminder shows from this long before the deadline (FR2.1)
 * - followUpAfterDeadline: follow up this long after the deadline, if there is one (FR2.2)
 * - followUpAfterSent: otherwise follow up this long after sending (FR2.2)
 */
export const DEFAULT_REMINDER_SETTINGS = {
  deadline: { amount: 3, unit: "days" },
  followUpAfterDeadline: { amount: 2, unit: "weeks" },
  followUpAfterSent: { amount: 6, unit: "weeks" },
};
/** At most this many reminders at a time, so the pink stays meaningful */
export const MAX_REMINDERS = 3;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * A setting in days: {amount: 2, unit: "weeks"} -> 14.
 *
 * @param {{amount: number, unit: string}} setting
 * @returns {number}
 */
export function toDays(setting) {
  return setting.unit === "weeks" ? setting.amount * 7 : setting.amount;
}

/** Midnight at the start of the given day, in local time */
function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

/**
 * Whole calendar days from `from` to `to` (negative if `to` is in the past).
 *
 * @param {Date} from
 * @param {Date|string} to
 * @returns {number}
 */
export function daysBetween(from, to) {
  return Math.round((startOfDay(to) - startOfDay(from)) / DAY_MS);
}

/**
 * Time in plain words: "today", "tomorrow", "in 3 days", "3 days late".
 *
 * @param {number} days - From daysBetween
 * @returns {string}
 */
export function fuzzyTime(days) {
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days > 1) return `in ${days} days`;
  if (days === -1) return "1 day late";
  return `${-days} days late`;
}

/**
 * Build the reminders for the header band.
 * - Deadline: the deadline is 0 to N days away (the user's setting, default 3)
 *   and the application is not sent yet. A passed deadline is not shown:
 *   nothing can be saved there.
 * - Follow-up: the application is sent, the status is still "applied"
 *   (no answer yet) and the follow-up date is reached. It stays until the
 *   status changes, because following up late is still possible.
 * Rejected, accepted and closed applications get no reminders (FR2.5).
 * Deadlines come first (they can be missed), then follow-ups. Within each,
 * the most urgent first. Only the first three are shown. When one is done,
 * the next urgent one moves up.
 *
 * @param {Array<Object>} applications - The user's applications
 * @param {Object<string, Date>} sentDates - Application id -> date "Application sent" was ticked
 * @param {Date} today
 * @param {Object} [settings] - The user's reminder settings; defaults if left out
 * @returns {Array<{applicationId: string, companyName: string, kind: string, days: number}>}
 */
export function buildReminders(applications, sentDates, today, settings = DEFAULT_REMINDER_SETTINGS) {
  const deadlineDays = toDays(settings.deadline);
  const afterDeadlineDays = toDays(settings.followUpAfterDeadline);
  const afterSentDays = toDays(settings.followUpAfterSent);
  const deadlines = [];
  const followUps = [];

  for (const app of applications) {
    if (["rejected", "accepted", "inactive"].includes(app.status)) continue;
    const sent = sentDates[app.id];

    if (!sent) {
      if (!app.deadline) continue;
      const days = daysBetween(today, app.deadline);
      if (days >= 0 && days <= deadlineDays) {
        deadlines.push({ applicationId: app.id, companyName: app.company?.get("companyName"), kind: "application due", days });
      }
    } else if (app.status === "applied") {
      const followUpDate = app.deadline
        ? new Date(startOfDay(app.deadline).getTime() + afterDeadlineDays * DAY_MS)
        : new Date(startOfDay(sent).getTime() + afterSentDays * DAY_MS);
      const days = daysBetween(today, followUpDate);
      if (days <= 0) {
        followUps.push({ applicationId: app.id, companyName: app.company?.get("companyName"), kind: "follow up", days });
      }
    }
  }

  deadlines.sort((a, b) => a.days - b.days);
  followUps.sort((a, b) => a.days - b.days);
  return [...deadlines, ...followUps].slice(0, MAX_REMINDERS);
}
