import { useState } from "react";

/** All possible application statuses for the status dropdown */
const STATUSES = ["saved", "applied", "interview", "accepted", "rejected", "closed"];

/**
 * Format a date value to a readable string (e.g. "21 Nov 2026").
 * Returns null if no date is provided.
 *
 * @param {Date|string|null} d - Date to format
 * @returns {string|null} Formatted date string or null
 */
const formatDate = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : null;

/**
 * Right-side panel showing full details of the selected application.
 * Displays: company info, status dropdown, details (deadline, URL, notes),
 * task checklist with add/delete/toggle, and edit/delete actions.
 *
 * Uses Lifting State Up — all data modifications call parent callbacks
 * rather than managing their own data fetching.
 *
 * @param {Object} props
 * @param {Object|null} props.application - Currently selected application
 * @param {Array<Object>} props.tasks - Tasks belonging to the selected application
 * @param {Function} props.onToggleTask - Toggle task completion (taskId)
 * @param {Function} props.onAddTask - Add a new custom task (title)
 * @param {Function} props.onDeleteTask - Delete a task (taskId)
 * @param {Function} props.onStatusChange - Change application status (appId, newStatus)
 * @param {Function} props.onEdit - Enter edit mode for this application
 * @param {Function} props.onDeleteApplication - Delete this application (appId)
 * @param {Function} [props.onBack] - Mobile back button handler
 * @param {boolean} [props.readOnly] - Shared with me: show, but no changing
 * @param {Array<Object>} [props.comments] - Feedback on this application
 * @param {Function} [props.onAddComment] - Add a comment (text)
 * @param {Function} [props.onDeleteComment] - Delete a comment (commentId)
 * @param {string} [props.currentUserId] - Logged-in user, to show delete on own comments
 * @param {string|null} [props.ownerName] - Owner's name when viewing a shared list
 * @param {string} [props.backLabel] - Where the mobile back button leads (list name)
 */
export default function DetailPanel({
  application,
  tasks = [],
  onToggleTask,
  onAddTask,
  onDeleteTask,
  onStatusChange,
  onEdit,
  onDeleteApplication,
  onBack,
  readOnly = false,
  comments = [],
  onAddComment,
  onDeleteComment,
  currentUserId,
  ownerName = null,
  backLabel = "All applications",
}) {
  const [newStepTitle, setNewStepTitle] = useState("");
  const [newComment, setNewComment] = useState("");
  const [showAddStep, setShowAddStep] = useState(false);

  if (!application) return null;

  /** Validate and submit a new custom task, then reset the input */
  function handleAddStep() {
    if (newStepTitle.trim() === "") return;
    onAddTask(newStepTitle.trim());
    setNewStepTitle("");
    setShowAddStep(false);
  }

  /** Post a comment, then empty the field */
  async function handlePostComment(e) {
    e.preventDefault();
    if (newComment.trim() === "") return;
    await onAddComment(newComment.trim());
    setNewComment("");
  }

  /** Pass the new status value to the parent callback */
  function handleStatusChange(e) {
    onStatusChange(application.id, e.target.value);
  }

  return (
    <aside className="detail-panel">
      {onBack && (
        <button className="ghost-btn detail-back" onClick={onBack}>
          ‹ {backLabel}
        </button>
      )}

      <div className="detail-header">
        <div>
          <h2>{application.companyName}</h2>
          <p className="detail-muted">{application.jobTitle}</p>
        </div>
        {!readOnly && (
          <div className="detail-actions">
            <button className="btn btn-secondary btn-sm" onClick={() => onEdit(application)}>Edit</button>
            <button className="btn btn-danger btn-sm" onClick={() => onDeleteApplication(application.id)}>Delete</button>
          </div>
        )}
      </div>

      <div className="detail-selectors">
        <div className="detail-select-group">
          <label>Status</label>
          <select
            className="detail-select"
            value={application.status}
            onChange={handleStatusChange}
            disabled={readOnly}
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      <h3 className="detail-section-title">Details</h3>
      <dl className="detail-list">
        {application.deadline && (
          <>
            <dt>Deadline</dt>
            <dd>{formatDate(application.deadline)}</dd>
          </>
        )}
        {application.url && (
          <>
            <dt>Posting</dt>
            <dd>
              <a
                href={application.url}
                className="detail-link"
                target="_blank"
                rel="noopener noreferrer"
              >
                {application.url.replace(/^https?:\/\//, "")}
              </a>
            </dd>
          </>
        )}
        {application.notes && (
          <>
            <dt>Notes</dt>
            <dd>{application.notes}</dd>
          </>
        )}
      </dl>

      <h3 className="detail-section-title">Steps</h3>
      <ul className="step-list">
        {tasks.map((task) => {
          const isSubmit = task.taskType === "submit";
          return (
            <li key={task.id} className="step-item">
              <span
                className={`step-check${task.completedAt ? " step-done" : ""}`}
                onClick={readOnly ? undefined : () => onToggleTask(task.id)}
              >
                {task.completedAt ? "✓" : ""}
              </span>
              <span
                className={`step-text${task.completedAt ? " step-text-done" : ""}`}
              >
                {task.title}
              </span>
              <span className="step-meta">
                {task.completedAt
                  ? formatDate(task.completedAt)
                  : isSubmit
                    ? "always here"
                    : ""}
              </span>
              {!isSubmit && !readOnly && (
                <button
                  className="ghost-btn ghost-btn--delete"
                  onClick={() => onDeleteTask(task.id)}
                  title="Delete step"
                >
                  ×
                </button>
              )}
            </li>
          );
        })}
      </ul>

      {readOnly ? null : showAddStep ? (
        <div className="add-step-form">
          <input
            type="text"
            className="add-step-input"
            placeholder="Step title..."
            value={newStepTitle}
            onChange={(e) => setNewStepTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAddStep()}
            autoFocus
          />
          <button className="btn btn-primary btn-sm" onClick={handleAddStep}>
            Add
          </button>
          <button
            className="ghost-btn"
            onClick={() => {
              setShowAddStep(false);
              setNewStepTitle("");
            }}
          >
            Cancel
          </button>
        </div>
      ) : (
        <button className="ghost-btn" onClick={() => setShowAddStep(true)}>
          + Add step
        </button>
      )}

      <h3 className="detail-section-title">Feedback</h3>
      {comments.length === 0 ? (
        <p className="detail-muted">No feedback yet.</p>
      ) : (
        <ul className="comment-list">
          {comments.map((c) => (
            <li key={c.id} className="comment">
              <div className="comment-head">
                <strong>{c.authorName}</strong>
                <span className="detail-muted">{formatDate(c.createdAt)}</span>
                {c.authorId === currentUserId && (
                  <button
                    className="ghost-btn ghost-btn--delete"
                    onClick={() => onDeleteComment(c.id)}
                    aria-label="Delete comment"
                  >
                    ×
                  </button>
                )}
              </div>
              <p>{c.text}</p>
            </li>
          ))}
        </ul>
      )}
      <form className="comment-form" onSubmit={handlePostComment}>
        <label htmlFor="newComment" className="visually-hidden">
          Feedback
        </label>
        <textarea
          id="newComment"
          rows={2}
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder={
            ownerName
              ? `Leave feedback for ${ownerName}...`
              : "Add a note for the people you shared this with..."
          }
        />
        <button type="submit" className="btn btn-primary btn-sm">
          Post
        </button>
      </form>

      {application.postingText && (
        <>
          <h3 className="detail-section-title">Job posting</h3>
          <p className="posting-text">{application.postingText}</p>
          <button className="ghost-btn ghost-btn--accent">
            Show full text ›
          </button>
        </>
      )}
    </aside>
  );
}
