import Parse from "./parse.js";
import { DEFAULT_REMINDER_SETTINGS } from "../utilities/reminders.js";

/**
 * Reminder settings (Customize Reminder Settings, wireframe 07).
 * One ReminderSettings row per user. Its ACL lets only that user read and
 * change it, the same way lists and applications are protected.
 *
 * Each rule is stored as a number and a unit ("days" or "weeks"), so the
 * form shows it back the way the user typed it.
 */

const FIELDS = ["deadline", "followUpAfterDeadline", "followUpAfterSent"];

/**
 * Find the logged-in user's settings row, or undefined if there is none yet.
 *
 * @returns {Promise<Parse.Object|undefined>}
 */
function findMyRow() {
  return new Parse.Query("ReminderSettings").equalTo("owner", Parse.User.current()).first();
}

/**
 * The logged-in user's reminder settings. A user who never saved any gets
 * the defaults (3 days, 2 weeks, 6 weeks), the numbers the app used before.
 *
 * @returns {Promise<Object>} {deadline, followUpAfterDeadline, followUpAfterSent},
 *   each {amount: number, unit: "days"|"weeks"}
 */
export async function getReminderSettings() {
  const row = await findMyRow();
  const settings = {};
  for (const field of FIELDS) {
    const amount = row?.get(`${field}Amount`);
    const unit = row?.get(`${field}Unit`);
    settings[field] =
      typeof amount === "number" && (unit === "days" || unit === "weeks")
        ? { amount, unit }
        : { ...DEFAULT_REMINDER_SETTINGS[field] };
  }
  return settings;
}

/**
 * Save the logged-in user's reminder settings (creates the row the first time).
 * Each number must be a whole number from 1 to 365.
 *
 * @param {Object} settings - Same shape as getReminderSettings returns
 */
export async function saveReminderSettings(settings) {
  for (const field of FIELDS) {
    const { amount, unit } = settings[field];
    if (!Number.isInteger(amount) || amount < 1 || amount > 365) {
      throw new Error("Use a whole number from 1 to 365.");
    }
    if (unit !== "days" && unit !== "weeks") {
      throw new Error("Choose days or weeks.");
    }
  }

  const me = Parse.User.current();
  let row = await findMyRow();
  if (!row) {
    row = new (Parse.Object.extend("ReminderSettings"))();
    row.set("owner", me);
    row.setACL(new Parse.ACL(me)); // only I may read and change my settings
  }
  for (const field of FIELDS) {
    row.set(`${field}Amount`, settings[field].amount);
    row.set(`${field}Unit`, settings[field].unit);
  }
  await row.save();
}
