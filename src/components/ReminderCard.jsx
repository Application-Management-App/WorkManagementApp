/**
 * Card showing the next open step of an application, in the header band.
 * Tapping it opens that application.
 *
 * @param {Object} props
 * @param {Object} props.task - Step with companyName, title and applicationId
 * @param {Function} props.onOpen - Called with the application id
 */
export default function ReminderCard({ task, onOpen }) {
  return (
    <button className="card card-reminder card-button" onClick={() => onOpen(task.applicationId)}>
      <span>
        <strong>{task.companyName}</strong> {task.title}
      </span>
      <span className="arrow" aria-hidden="true">›</span>
    </button>
  );
}
