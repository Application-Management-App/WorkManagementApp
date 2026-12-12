import { Fragment, useState, useEffect } from "react";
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
 * A date as the value of a date field ("2026-10-25"), in local time.
 *
 * @param {Date} d
 * @returns {string}
 */
const toDateInput = (d) => {
  const date = new Date(d);
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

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
 * @param {Function} props.onEditTask - Changes to custom task
 * @param {Function} props.onDeleteTask - Delete a task (taskId)
 * @param {Function} props.onStatusChange - Change application status (appId, newStatus)
 * @param {Function} props.onEdit - Enter edit mode for this application
 * @param {Function} [props.onBack] - Mobile back button handler
 * @param {boolean} [props.readOnly] - Shared with me: show, but no changing
 * @param {Array<Object>} [props.comments] - Feedback on this application
 * @param {Function} [props.onAddComment] - Add a comment (text)
 * @param {Function} [props.onDeleteComment] - Delete a comment (commentId)
 * @param {string} [props.currentUserId] - Logged-in user, to show delete on own comments
 * @param {boolean} [props.showFeedback] - The list is shared, so feedback is shown
 * @param {boolean} [props.isOwner] - My own application: I may delete all feedback on it
 * @param {string|null} [props.ownerName] - Owner's name when viewing a shared list
 * @param {string} [props.backLabel] - Where the mobile back button leads (list name)
 * @param {Array<Object>} [props.lists] - The user's lists, for the list dropdown
 * @param {Function} [props.onListChange] - Move the application (appId, listId or null)
 * @param {Function} [props.onChangeSentDate] - Change the sent date (taskId, date)
 */
export default function DetailPanel({
  application,
  tasks = [],
  onToggleTask,
  onAddTask,
  onEditTask,
  onDeleteTask,
  onStatusChange,
  onEdit,
  onBack,
  readOnly = false,
  comments = [],
  onAddComment,
  onDeleteComment,
  currentUserId,
  showFeedback = false,
  isOwner = false,
  ownerName = null,
  backLabel = "All applications",
  lists = [],
  onListChange,
  onChangeSentDate,
}) {
  const [newStepTitle, setNewStepTitle] = useState("");
  // Changing the sent date (FR3.7): which application the box is open for,
  // its value and error. Opening another application closes the box.
  const [sentDateFor, setSentDateFor] = useState(null);
  const [sentDateValue, setSentDateValue] = useState("");
  const [sentDateError, setSentDateError] = useState("");
  // The comment waiting for "Delete this feedback?" to be confirmed
  const [commentToDelete, setCommentToDelete] = useState(null);

  // Escape closes the delete question
  useEffect(() => {
    if (!commentToDelete) return;
    function closeOnEscape(e) {
      if (e.key === "Escape") setCommentToDelete(null);
    }
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [commentToDelete]);

  const editingSentDate = application != null && sentDateFor === application.id;
  const sentStep = tasks.find((t) => t.taskType === "submit");
  const sentDate = sentStep?.completedAt ?? null;

  /** Open the box to change the sent date, filled in with the current one */
  function openSentDate() {
    setSentDateValue(toDateInput(sentDate));
    setSentDateError("");
    setSentDateFor(application.id);
  }

  /** Check the new sent date, then save it */
  async function handleSaveSentDate(e) {
    e.preventDefault();
    if (sentDateValue === "") {
      setSentDateError("Choose a date.");
      return;
    }
    const [year, month, day] = sentDateValue.split("-").map(Number);
    // Midday, so the date stays the same in every time zone
    const date = new Date(year, month - 1, day, 12);
    if (date > new Date()) {
      setSentDateError("The date can't be in the future.");
      return;
    }
    try {
      await onChangeSentDate(sentStep.id, date);
      setSentDateFor(null);
    } catch (err) {
      setSentDateError(err.message);
    }
  }

  /** Delete the comment after "Delete" in the question */
  async function handleConfirmDelete() {
    const id = commentToDelete.id;
    setCommentToDelete(null);
    await onDeleteComment(id);
  }
  const [showAddStep, setShowAddStep] = useState(false);
  const [editingStepID, setEditingStepID] = useState("");

  const [taskError, setTaskError] = useState("");

  const [newComment, setNewComment] = useState("");

  const [detailsCollapsed, setDetailsCollapsed] = useState(false);
  const [stepsCollapsed, setStepsCollapsed] = useState(false);
  const [feedbackCollapsed, setFeedbackCollapsed] = useState(false);

  const [postingOpen, setPostingOpen] = useState(false);

  if (!application) return null;

  /**
   * 
   * @param {string} trimmed 
   * @param {string} previousStepName 
   * @returns {boolean}
   */
  function doesStepExist(trimmed, previousStepName = "") {
    return tasks.some((t) => {
      t.title?.trim().toLowerCase() === trimmed || 
      trimmed === "application sent" || 
      previousStepName && (trimmed !== previousStepName)
    })
  }

  /** Validate and submit a new custom task, then reset the input */
  function handleAddStep(text) {
    const trimmed = text.trim();

    if (trimmed === "") {
      setTaskError("Steps require a name");
      return;
    }
    else if (doesStepExist(trimmed.toLowerCase())) {
      setTaskError("That task already exists");
      return;
    }
    setTaskError("");

    onAddTask(trimmed);
    setNewStepTitle("");
    setShowAddStep(false);
  }

  /**
   * Enter edit mode for the step
   * Edit mode only allows you to change the name of the step
   * @param {string} newText
   * @param {string} id
   * @param {boolean} canBeEdited
   */
  function handleEditStep(e, newText, id, canBeEdited = true) {
    e.stopPropagation();

    if (!canBeEdited) return;

    setNewStepTitle(newText);
    setEditingStepID(id);
    setShowAddStep(false);
    setTaskError(""); 
  }

  function handleCancelEditStep() {
    setEditingStepID("");
    setNewStepTitle("");
    setTaskError("");
  }

  function handleSaveStepEdits(taskId) {
    const trimmed = newStepTitle.trim();

    if (trimmed === "") {
      if (taskId) onDeleteTask(taskId);
      return;
    }
    else if (doesStepExist(trimmed.toLowerCase(), tasks.find((t) => t.id === taskId)?.title ?? "")) {
      setTaskError("That task already exists");
      return;
    }
    setTaskError("");

    onEditTask(taskId, trimmed);
    setNewStepTitle("");
    setEditingStepID("");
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

  const unsortedList = lists.find((list) => list.isDefault);
  const remainingCustomLists = lists.filter((list) => !list.isDefault);

  return (
    <aside className="detail-panel">
      {onBack && (
        <span className="detail-panel-top-bar-fixed">
          <button className="ghost-btn detail-back" onClick={onBack}>
            ‹ {backLabel}
          </button>
        </span>
      )}

      <div className="detail-header">
        <div>
          <h2>{application.company?.get("companyName")}</h2>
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
              {unsortedList && (
                <option key={unsortedList.id} value={unsortedList.id}>
                  {unsortedList.name}
                </option>
              )}
              
              {remainingCustomLists && (remainingCustomLists.map((list) => (
                <option key={list.id} value={list.id}>
                  {list.name}
                </option>
              )))}
            </select>
          )}
        </div>
      </div>

      {application.deadline && (
        <>
          {/** Place reminder here */}
        </>
      )}
      


      <span className="collapsible-section-header" onClick={() => setDetailsCollapsed(!detailsCollapsed)}>
        <h3 className="detail-section-title">Details</h3>
      </span>
      {!detailsCollapsed && (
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
                  <dt>Link</dt>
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
      )}
      
      <span className="collapsible-section-header" onClick={() => setStepsCollapsed(!stepsCollapsed)}>
        <h3 className="detail-section-title">Steps</h3>
      </span>
      {!stepsCollapsed && (
        <>    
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
                  
                  {editingStepID === task.id && !isSubmit && !readOnly && !showAddStep ? (
                    <span className="add-step-input-container">
                      <span className="input-with-counter">
                        <input
                          type="text"
                          className="add-step-input"
                          placeholder="Step title..."
                          value={newStepTitle}
                          maxLength={60}
                          onChange={(e) => setNewStepTitle(e.target.value)}
                          onKeyDown={(e) => {if (e.key === "Enter") {handleSaveStepEdits(task.id)} else if (e.key === "Escape") {handleCancelEditStep()}}}
                          onBlur={(e) => handleSaveStepEdits(task.id)}
                          autoFocus
                          aria-invalid={taskError ? "true" : "false"}    
                          aria-describedby={taskError ? "taskError" : undefined}
                        />
                        <span className="detail-muted detail-empty char-counter">
                          {newStepTitle.length} / 60
                        </span>
                      </span>
                      {taskError && (
                        <p id="taskError" className="form-error">
                          {taskError}
                        </p>
                      )}
                    </span>
                  ) : (
                    <span className="step-text" onClick={(e) => {handleEditStep(e, task.title, task.id, !isSubmit && !readOnly)}}>{task.title}</span>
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
              <span className="add-step-input-container">
                <span className="input-with-counter">
                  <input
                    type="text"
                    className="add-step-input"
                    placeholder="Step title..."
                    value={newStepTitle}
                    maxLength={60}
                    onChange={(e) => setNewStepTitle(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAddStep(newStepTitle)}
                    autoFocus
                    aria-invalid={taskError ? "true" : "false"}    
                    aria-describedby={taskError ? "taskError" : undefined}
                  />
                  <span className="detail-muted detail-empty char-counter">
                    {newStepTitle.length} / 60
                  </span>
                </span>
                {taskError && (
                  <p id="taskError" className="form-error">
                    {taskError}
                  </p>
                )}
              </span>

              <span className="add-step-btn-container">
                <button className="btn btn-primary btn-sm" onClick={() => handleAddStep(newStepTitle)}>
                  Add
                </button>
                <button
                  className="ghost-btn"
                  onClick={() => {
                    setTaskError("");
                    setShowAddStep(false);
                    setNewStepTitle("");
                  }}
                >
                  Cancel
                </button>
              </span>
            </div>
          ) : (
            <button className="ghost-btn" onClick={() => {setShowAddStep(true), setTaskError("")}}>
              + Add step
            </button>
          )}
        </>
      )}

      <span className="collapsible-section-header" onClick={() => setFeedbackCollapsed(!feedbackCollapsed)}>
        <h3 className="detail-section-title">Feedback</h3>
      </span>
      {!feedbackCollapsed && (
        <>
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
        </>
      )}
      
      <h3 className="detail-section-title">Steps</h3>
      <ul className="step-list">
        {tasks.map((task) => {
          const isSubmit = task.taskType === "submit";
          const done = Boolean(task.completedAt);
          return (
            <Fragment key={task.id}>
              <li className="step-item">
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
                <label htmlFor={`step-${task.id}`} className="step-label">
                  <span className={`step-box${done ? " step-box--done" : ""}`} aria-hidden="true">
                    {done && <img src={tick} alt="" className="step-tick" />}
                  </span>
                  <span className="step-text">{task.title}</span>
                </label>
                <span className="step-meta">
                  {isSubmit && done ? (
                    <>
                      Sent {formatDate(task.completedAt)}
                      {!readOnly && !editingSentDate && (
                        <>
                          {" · "}
                          <button
                            className="ghost-btn step-change"
                            onClick={openSentDate}
                            aria-label="Change the date the application was sent"
                          >
                            Change ›
                          </button>
                        </>
                      )}
                    </>
                  ) : done ? (
                    `done ${formatDate(task.completedAt)}`
                  ) : isSubmit ? (
                    "always here"
                  ) : (
                    ""
                  )}
                </span>
                {!isSubmit && !readOnly && (
                  <button
                    className="ghost-btn ghost-btn--delete"
                    onClick={() => onDeleteTask(task.id)}
                    aria-label={`Delete step ${task.title}`}
                  >
                    ×
                  </button>
                )}
              </li>
              {isSubmit && done && editingSentDate && (
                <li className="sent-date-box">
                  <form onSubmit={handleSaveSentDate} noValidate>
                    <div className="form-field">
                      <label htmlFor="sentDate">Sent on</label>
                      <div className="sent-date-row">
                        <input
                          id="sentDate"
                          type="date"
                          value={sentDateValue}
                          max={toDateInput(new Date())}
                          onChange={(e) => {
                            setSentDateValue(e.target.value);
                            setSentDateError("");
                          }}
                          aria-invalid={sentDateError ? "true" : "false"}
                          aria-describedby="sentDateHint"
                          autoFocus
                        />
                        <button type="button" className="btn btn-secondary" onClick={() => setSentDateFor(null)}>
                          Cancel
                        </button>
                        <button type="submit" className="btn btn-primary">
                          Save
                        </button>
                      </div>
                    </div>
                    {sentDateError && (
                      <p className="form-error" role="alert">
                        {sentDateError}
                      </p>
                    )}
                    <p id="sentDateHint" className="sent-date-hint">
                      {application.deadline
                        ? "The follow-up reminder is calculated from the deadline. Change the date if you sent it on another day."
                        : "The follow-up reminder is calculated from this date."}
                    </p>
                  </form>
                </li>
              )}
            </Fragment>
          );
        })}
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

      {showFeedback && (
        <>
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
                    {(isOwner || c.authorId === currentUserId) && (
                      <button
                        className="ghost-btn ghost-btn--delete"
                        onClick={() => setCommentToDelete(c)}
                        aria-label={`Delete feedback from ${c.authorName}`}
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
            <div className="form-field">
              <label htmlFor="newComment">Write feedback</label>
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
            </div>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={newComment.trim() === ""}
            >
              Post
            </button>
          </form>
        </>
      )}

      {commentToDelete && (
        <div
          className="share-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCommentToDelete(null);
          }}
        >
          <section
            className="share-box share-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="deleteFeedbackTitle"
            aria-describedby="deleteFeedbackText"
          >
            <h3 id="deleteFeedbackTitle">
              {commentToDelete.authorId === currentUserId
                ? "Delete your feedback?"
                : `Delete feedback from ${commentToDelete.authorName}?`}
            </h3>
            <p id="deleteFeedbackText" className="dialog-text">
              It is removed for everyone who can see this list.
            </p>
            <div className="dialog-buttons">
              <button className="btn btn-secondary" onClick={() => setCommentToDelete(null)} autoFocus>
                Cancel
              </button>
              <button className="btn btn-danger" onClick={handleConfirmDelete}>
                Delete
              </button>
            </div>
          </section>
        </div>
      )}

      {application.postingText && (
        <>
          <h3 className="detail-section-title">Job Description</h3>
          <p className={postingOpen ? "posting-text posting-text--open" : "posting-text"}>
            {application.postingText}
          </p>
          {(
            <button className="ghost-btn ghost-btn--accent" onClick={() => setPostingOpen(!postingOpen)}>
              {postingOpen ? "Show less" : "Show full text ›"}
            </button>
          )}
        </>
      )}
    </aside>
  );
}
