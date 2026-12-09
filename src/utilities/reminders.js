/**
 * Reminders: which applications need attention now (R2).
 * A pure function: it only calculates from the data it gets, so it is easy
 * to test and to explain. The numbers are the defaults from our requirements.
 * changing them in Settings (FR2.1, FR2.6) comes later.
 */

/** A deadline reminder shows from this many days before the deadline (FR2.1) */
export const DEADLINE_REMINDER_DAYS = 3;
/** Follow up this many days after the deadline, if there is one (FR2.2) */
export const FOLLOW_UP_AFTER_DEADLINE_DAYS = 14;
/** Otherwise follow up this many days after sending (FR2.2) */
export const FOLLOW_UP_AFTER_SENT_DAYS = 42;
/** At most this many reminders at a time, so the pink stays meaningful */
export const MAX_REMINDERS = 3;

const DAY_MS = 24 * 60 * 60 * 1000;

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
 * - Deadline: the deadline is 0 to 3 days away and the application is not
 *   sent yet. A passed deadline is not shown: nothing can be saved there.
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
 * @returns {Array<{applicationId: string, companyName: string, kind: string, days: number}>}
 */
export function buildReminders(applications, sentDates, today) {
  const deadlines = [];
  const followUps = [];

  for (const app of applications) {
    if (["rejected", "accepted", "inactive"].includes(app.status)) continue;
    const sent = sentDates[app.id];

    if (!sent) {
      if (!app.deadline) continue;
      const days = daysBetween(today, app.deadline);
      if (days >= 0 && days <= DEADLINE_REMINDER_DAYS) {
        deadlines.push({ applicationId: app.id, companyName: app.company?.get("companyName"), kind: "application due", days });
      }
    } else if (app.status === "applied") {
      const followUpDate = app.deadline
        ? new Date(startOfDay(app.deadline).getTime() + FOLLOW_UP_AFTER_DEADLINE_DAYS * DAY_MS)
        : new Date(startOfDay(sent).getTime() + FOLLOW_UP_AFTER_SENT_DAYS * DAY_MS);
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
