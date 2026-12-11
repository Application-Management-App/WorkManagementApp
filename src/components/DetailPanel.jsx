import { useState } from "react";
import tick from "../assets/tick.svg";

/** All possible application statuses for the status dropdown */
const STATUSES = ["saved", "applied", "interview", "accepted", "rejected", "inactive"];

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
 * @param {Function} [props.onBack] - Mobile back button handler
 * @param {boolean} [props.readOnly] - Shared with me: show, but no changing
 * @param {Array<Object>} [props.comments] - Feedback on this application
 * @param {Function} [props.onAddComment] - Add a comment (text)
 * @param {Function} [props.onDeleteComment] - Delete a comment (commentId)
 * @param {string} [props.currentUserId] - Logged-in user, to show delete on own comments
 * @param {string|null} [props.ownerName] - Owner's name when viewing a shared list
 * @param {string} [props.backLabel] - Where the mobile back button leads (list name)
 * @param {Array<Object>} [props.lists] - The user's lists, for the list dropdown
 * @param {Function} [props.onListChange] - Move the application (appId, listId or null)
 */
export default function DetailPanel({
  application,
  tasks = [],
  onToggleTask,
  onAddTask,
  onDeleteTask,
  onStatusChange,
  onEdit,
  onBack,
  readOnly = false,
  comments = [],
  onAddComment,
  onDeleteComment,
  currentUserId,
  ownerName = null,
  backLabel = "All applications",
  lists = [],
  onListChange,
}) {
  const [newStepTitle, setNewStepTitle] = useState("");
  const [newComment, setNewComment] = useState("");
  const [showAddStep, setShowAddStep] = useState(false);
  const [postingOpen, setPostingOpen] = useState(false);
  const [editingStep, setEditingStep] = useState(false);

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
          <h2>{application.company.get("companyName")}</h2>
          {application.jobTitle && <p className="text-meta">{application.jobTitle}</p>}
        </div>
        {!readOnly && (
          <button className="btn btn-secondary" onClick={() => onEdit(application)}>
            Edit
          </button>
        )}
      </div>

      <div className="detail-selectors">
        <div className="detail-select-group">
          <label htmlFor="detailStatus">Status</label>
          <select
            id="detailStatus"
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
        <div className="detail-select-group">
          <label htmlFor="detailList">List</label>
          {readOnly ? (
            <p id="detailList">{application.listName}</p>
          ) : (
            <select
              id="detailList"
              className="detail-select"
              value={application.listId || ""}
              onChange={(e) => onListChange(application.id, e.target.value || null)}
            >
              <option value="">Unsorted</option>
              {lists.map((list) => (
                <option key={list.id} value={list.id}>
                  {list.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {application.deadline && (
        <>
          {/** Place reminder here */}
        </>
      )}
      



      <h3 className="detail-section-title">Details</h3>
      <dl className="detail-list">
        {application.deadline || application.url || application.contactPeople || application.notes ? (
          <>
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
            {application.contactPeople && (
              <>
                <dt>Contact</dt>
                <dd>
                  {application.contactPeople.get("contactName")}

                  {(application.contactPeople.get("contactEmail") || application.contactPeople.get("contactPhoneNumber")) && (
                    <>
                      {application.contactPeople.get("contactName") && <br/>}

                      {application.contactPeople.get("contactEmail") && (
                        <a
                          href={`mailto:${application.contactPeople.get("contactEmail")}`}
                          className="detail-link"
                        >
                          {application.contactPeople.get("contactEmail")}
                        </a>
                      )}
                      
                      {application.contactPeople.get("contactEmail") && application.contactPeople.get("contactPhoneNumber") && (
                        <span className="detail-separator">·</span>
                      )}

                      {application.contactPeople.get("contactPhoneNumber") && (
                        <a
                          href={`tel:${application.contactPeople.get("contactPhoneNumber").replace(/\s+/g, "")}`}
                          className="detail-link"
                        >
                          {application.contactPeople.get("contactPhoneNumber")}
                        </a>
                      )}
                    </>
                  )}
                </dd>
              </>
            )}
            {application.notes && (
              <>
                <dt>Notes</dt>
                <dd>{application.notes}</dd>
              </>
            )}
          </> 
        ) : (
          <p className="detail-muted detail-empty">No details have been added</p>
        )}
        
      </dl>

      <h3 className="detail-section-title">Steps</h3>
      <ul className="step-list">
        {tasks.map((task) => {
          const isSubmit = task.taskType === "submit";
          const done = Boolean(task.completedAt);
          return (
            <li key={task.id} className="step-item">
              {/* A real checkbox, so keyboard and screen readers work;
                  it is hidden and drawn as a box with the pencil tick */}
              
              <input
                id={`step-${task.id}`}
                type="checkbox"
                className="visually-hidden step-input"
                checked={done}
                onChange={() => onToggleTask(task.id)}
                disabled={readOnly}
              />
              <label htmlFor={`step-${task.id}`} className="step-label step-box-area">
                <span className={`step-box${done ? " step-box--done" : ""}`} aria-hidden="true">
                  {done && <img src={tick} alt="" className="step-tick" />}
                </span>
              </label>
              
              {!editingStep ? (
                <span className="step-text" onClick={() => {setEditingStep(true), setNewStepTitle(task.title)}}>{task.title}</span>
              ) : (
                <input
                  type="text"
                  className="add-step-input"
                  placeholder="Step title..."
                  value={newStepTitle}
                  onChange={(e) => setNewStepTitle(e.target.value)}
                  onKeyDown={(e) => {if (e.key === "Enter") {handleAddStep()} else if (e.key === "Escape") {}}}
                  onBlur={() => setEditingStep(false)}
                  autoFocus
                />
              )}
              
              <span className="step-meta">
                {done ? `${formatDate(task.completedAt)}` : ""}
              </span>
              {!isSubmit && !readOnly ? (
                <button
                  className="ghost-btn ghost-btn--delete"
                  onClick={() => onDeleteTask(task.id)}
                  aria-label={`Delete step ${task.title}`}
                >
                  ×
                </button>
              ) : (
                <span className="step-meta-always">always here</span>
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
        <p className="detail-muted feedback-empty">No feedback yet.</p>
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
      
      {/* 
        <h3 className="detail-section-title">Attached Files</h3>
      <ul className="file-list">
        {files.length === 0 ? (
          <p className="detail-muted file-empty">No files yet. Upload your CV or cover letter here</p>
        ) : (
          <>
            {files.map((file) => {
              return (
                <></>
              );
            })}
          </> 
        )}
      </ul>

      {readOnly ? null : showAddFile ? (
        <div className="add-step-form">
          <br></br>
        </div>
      ) : (
        <button className="ghost-btn" onClick={() => setShowAddFile(true)}>
          + Add File
        </button>
      )}




      */}

      {application.postingText && (
        <>
          <h3 className="detail-section-title">Job Description</h3>
          <p className={postingOpen ? "posting-text posting-text--open" : "posting-text"}>
            {application.postingText}
          </p>
          <button className="ghost-btn ghost-btn--accent" onClick={() => setPostingOpen(!postingOpen)}>
            {postingOpen ? "Show less" : "Show full text ›"}
          </button>
        </>
      )}
    </aside>
  );
}
