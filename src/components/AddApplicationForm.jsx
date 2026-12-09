import { useState } from "react";

/**
 * Form component for creating or editing a job application.
 * Used in two modes:
 *   - New mode: all fields start empty (no initialData prop)
 *   - Edit mode: fields are pre-filled from initialData prop
 *
 * Uses controlled inputs — each field's value is managed by React state.
 *
 * @param {Object} props
 * @param {Object} [props.initialData] - Pre-fill data for edit mode
 * @param {Function} props.onSubmit - Called with form data on submission
 * @param {Function} props.onCancel - Called when the user cancels
 * @param {Function} [props.onBack] - Mobile back button handler
 * @param {Array<Object>} [props.lists] - The user's lists, for the list picker
 * @param {string|null} [props.defaultListId] - List preselected for a new application
 * @param {string} [props.backLabel] - Where the mobile back button leads (list name)
 * @param {Function} [props.onDelete] - Edit mode only: delete this application
 */
export default function AddApplicationForm({ initialData, onSubmit, onCancel, onBack, lists = [], defaultListId = null, backLabel = "All applications", onDelete }) {
  const isEditing = Boolean(initialData);

  // Company {companyName: "", contactPerson: {}}
  const [companyName, setCompanyName] = useState(initialData?.company?.get("companyName") || "");
  const [contactPersonPointingAtCompany, setContactPersonPointingAtCompany] = useState("");

  //ContactPerson {contactName: "", contactEmail: "", contactPhoneNumber: "", contactCompany: ""});
  const [contactName, setContactName] = useState(initialData?.contactPeople?.get("contactName") || "");
  const [contactEmail, setContactEmail] = useState(initialData?.contactPeople?.get("contactEmail") || "");
  const [contactPhoneNumber, setContactPhoneNumber] = useState(initialData?.contactPeople?.get("contactPhoneNumber") || "");

  
  const [jobTitle, setJobTitle] = useState(initialData?.jobTitle || "");
  const [url, setUrl] = useState(initialData?.url || "");
  const [deadline, setDeadline] = useState(
    initialData?.deadline
      ? new Date(initialData.deadline).toISOString().split("T")[0]
      : ""
  );
  const [notes, setNotes] = useState(initialData?.notes || "");
  const [postingText, setPostingText] = useState(initialData?.postingText || "");
  // "" stands for Unsorted (no list) in the select
  const [listId, setListId] = useState(
    (isEditing ? initialData.listId : defaultListId) || ""
  );

  const [companyError, setCompanyError] = useState("");

  /** Validates required fields and calls onSubmit with trimmed data */
  function handleSubmit(e) {
    e.preventDefault();

    if (companyName.trim() === "") {
      setCompanyError("Add a company name to save.");
      return;
    }
    setCompanyError("");

    onSubmit({
      company: {
        companyName: companyName.trim(),
      },
      contactPeople: {
        contactName: contactName.trim(),
        contactEmail: contactEmail.trim(),
        contactPhoneNumber: contactPhoneNumber.trim(),
      },
      jobTitle: jobTitle.trim(),
      url: url.trim(),
      deadline: deadline || null,
      notes: notes.trim(),
      postingText: postingText.trim(),
      listId: listId || null,
    });
  }

  return (
    <aside className="detail-panel">
      {onBack && (
        <button className="ghost-btn detail-back" onClick={onBack}>
          ‹ {backLabel}
        </button>
      )}

      <div className="detail-header">
        <h2>{isEditing ? "Edit application" : "New application"}</h2>
        <button className="btn btn-secondary" onClick={onCancel}>
          Cancel
        </button>
      </div>

      <form className="add-app-form" onSubmit={handleSubmit}>
        <h3 className="detail-section-title">Application Details</h3>

        <div className="form-field">
          <label htmlFor="companyName">Company *</label>
          <input
            id="companyName"
            type="text"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="e.g. Google"
            aria-invalid={companyError ? "true" : "false"}
            aria-describedby={companyError ? "companyError" : undefined}
          />
          {companyError && (
            <p id="companyError" className="form-error">
              {companyError}
            </p>
          )}
        </div>

        <div className="form-field">
          <label htmlFor="list">List</label>
          <select id="list" value={listId} onChange={(e) => setListId(e.target.value)}>
            <option value="">Unsorted</option>
            {lists.map((list) => (
              <option key={list.id} value={list.id}>
                {list.name}
              </option>
            ))}
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="deadline">Deadline</label>
          <input
            id="deadline"
            type="date"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
          />
        </div>

        <div className="form-field">
          <label htmlFor="jobTitle">Job title</label>
          <input
            id="jobTitle"
            type="text"
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
            placeholder="e.g. Frontend Developer"
          />
        </div>

        <div className="form-field">
          <label htmlFor="url">Job posting URL</label>
          <input
            id="url"
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://..."
          />
        </div>

        <div className="form-field">
          <label htmlFor="postingText">Job posting text</label>
          <textarea
            id="postingText"
            value={postingText}
            onChange={(e) => setPostingText(e.target.value)}
            placeholder="Paste the text of the job posting"
            rows={4}
          />
        </div>

        <div className="form-field">
          <label htmlFor="notes">Notes</label>
          <textarea
            id="notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Any notes about this application..."
            rows={3}
          />
        </div>

        <h3 className="detail-section-title">Contact Person</h3>
        <div className="form-field">
          <label htmlFor="contactName">Contact Name</label>
          <input
            id="contactName"
            type="text"
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            placeholder="e.g. Jan"
          />
        </div>

        <div className="form-field">
          <label htmlFor="contactEmail">Email</label>
          <input
            id="contactEmail"
            type="text"
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            placeholder="e.g. jan@mail.com"
          />
        </div>

        <div className="form-field">
          <label htmlFor="contactPhoneNumber">Phone Number</label>
          <input
            id="contactPhoneNumber"
            type="text"
            value={contactPhoneNumber}
            onChange={(e) => setContactPhoneNumber(e.target.value)}
            placeholder="e.g. +45 00 00 00 00"
          />
        </div>
        <br/>

        <button type="submit" className="btn btn-primary">
          {isEditing ? "Save changes" : "Save application"}
        </button>
      </form>

      {isEditing && onDelete && (
        <button className="btn btn-danger delete-application" onClick={onDelete}>
          Delete application
        </button>
      )}
    </aside>
  );
}
