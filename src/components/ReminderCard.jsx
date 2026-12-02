import circle from "../assets/circle.svg";
import { fuzzyTime } from "../utilities/reminders.js";

/**
 * A reminder in the header band: company, what is due, and when, with the
 * time circled in pencil (hand-in 3). Tapping it opens the application.
 *
 * @param {Object} props
 * @param {{applicationId: string, companyName: string, kind: string, days: number}} props.reminder
 * @param {Function} props.onOpen - Called with the application id
 */
export default function ReminderCard({ reminder, onOpen }) {
  return (
    <button className="card card-reminder card-button" onClick={() => onOpen(reminder.applicationId)}>
      <span>
        <strong className="reminder-company">{reminder.companyName}</strong> {reminder.kind}{" "}
        <span className="circled">
          {fuzzyTime(reminder.days)}
          {/* Pencil circle: decoration only, hidden from screen readers */}
          <img src={circle} alt="" aria-hidden="true" className="circle-scribble" />
        </span>
      </span>
      <span className="arrow" aria-hidden="true">›</span>
    </button>
  );
}
