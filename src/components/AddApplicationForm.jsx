import { useState, useEffect } from "react";
import { findAllCompanies, findAllContactPeople } from "../services/companyContactService.js";
import { findUnsortedList } from "../services/listService.js";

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
 * @param {Object} props.onOpenOverlay
 */
export default function AddApplicationForm({ initialData, onSubmit, onCancel, onBack, lists = [], defaultListId = null, backLabel = "All applications", onDelete, onOpenOverlay }) {
  const isEditing = Boolean(initialData);

  // Company {companyName: "", contactPerson: {}}
  const [companyName, setCompanyName] = useState(initialData?.company?.get("companyName") || "");

  //ContactPerson {contactName: "", contactEmail: "", contactPhoneNumber: "", contactCompany: ""});
  const [contactName, setContactName] = useState(initialData?.contactPeople?.get("contactName") || "");
  const [contactEmail, setContactEmail] = useState(initialData?.contactPeople?.get("contactEmail") || "");
  const [contactPhoneNumber, setContactPhoneNumber] = useState(initialData?.contactPeople?.get("contactPhoneNumber") || "");

  // Other Application Details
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

  // Whether user has clicked/is focused on companyName and contactName input field
  const [companyNameFieldFocused, setCompanyNameFieldFocused] = useState(false);
  const [contactNameFieldFocused, setContactNameFieldFocused] = useState(false);

  // Lists of companies and contacts
  const [companies, setCompanies] = useState([]);
  const [companyContacts, setCompanyContacts] = useState([]);

  /**
   * Get all companies this user has logged in the database
   * Skip if whole list has already been found
   */
  useEffect(() => {
    if (!companyName || companies.length > 0) { setCompanies([]); return; }
    // Get a list of all companies
    findAllCompanies().then((company) => {
      setCompanies(company);
    }).catch(console.error);
  }, []);

  /**
   * Get all contacts pointing towards the company this application is pointing towards
   * Fetches everytime the company name gets changed, or when the full company list has been found
   */
  useEffect(() => {
    const matchingCompanies = companies.find((c) => c.companyName.toLowerCase() === companyName.trim().toLowerCase());  // Find the company name for this application

    if (!matchingCompanies) { setCompanyContacts([]); return; }

    findAllContactPeople(matchingCompanies.id).then((contact) => { 
      console.log("All contacts:  ", contact); 
      setCompanyContacts(contact); 
    }).catch(console.error)
  }, [companyName, companies]);

  const filteredCompanies = companies.filter((c) => autoSuggestionFilter(c.companyName, companyName));
  const filteredContacts = companyContacts.filter((c) => autoSuggestionFilter(c.contactName, contactName));

  const unsortedList = lists.find((list) => list.isDefault);
  const remainingCustomLists = lists.filter((list) => !list.isDefault);

  /**
   * @param {string} fieldValue           // What is written in the input field
   * @param {string} valueToFilter        // What it's being compared with
   * @returns {boolean}
   */
  function autoSuggestionFilter(fieldValue, valueToFilter) {
    const fV = fieldValue ?? "";
    const filterV = valueToFilter ?? "";
    return fV.toLowerCase().includes(filterV.trim().toLowerCase());
  }

  function selectSuggestedCompany(company) {
    setCompanyName(company.companyName);
    setCompanyNameFieldFocused(false);
  }
  function selectSuggestedContact(contactPerson) {
    setContactName(contactPerson.contactName);
    setContactEmail(contactPerson.contactEmail);
    setContactPhoneNumber(contactPerson.contactPhoneNumber);
    setContactNameFieldFocused(false);
  }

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
      listId: listId ?? findUnsortedList().id,
    });
  }

  function handleDeleteInput(e) {
    onOpenOverlay({
      title: `Delete ${companyName}?`,
      msg: `This action is permanent. Deleted applications can't be recovered`,
      cancelBtnText: "Cancel",
      confirmBtnText: "Delete"
    });
    onDelete(e);
  }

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
        <h2>{isEditing ? "Edit application" : "New application"}</h2>
        <button className="btn btn-secondary" onClick={onCancel}>
          Cancel
        </button>
      </div>

      <form className="add-app-form" onSubmit={handleSubmit}>
        <h3 className="detail-section-title">Application Details</h3>

        <div className="form-field">
          <label htmlFor="companyName">Company *</label>
          <span className="input-with-counter">
            <input
              id="companyName"
              type="text"
              value={companyName}
              maxLength={60}
              onChange={(e) => { setCompanyName(e.target.value); if (!companyNameFieldFocused) setCompanyNameFieldFocused(true)}}
              onFocus={() => { setCompanyNameFieldFocused(
                                filteredCompanies.length > 1 ? true : filteredCompanies[0]?.companyName !== companyName
                              );}}
              onBlur={() => setTimeout(() => setCompanyNameFieldFocused(false), 100)}
              placeholder="e.g. Google"
              aria-invalid={companyError ? "true" : "false"}
              aria-describedby={companyError ? "companyError" : undefined}
            />
            <span className="detail-muted detail-empty char-counter">
              {companyName.length} / 60
            </span>
          </span>
          {companyError && (
            <p id="companyError" className="form-error">
              {companyError}
            </p>
          )}

          {companyNameFieldFocused && filteredCompanies.length > 0 && (
            <>
              <div className="auto-suggest-dropdown">
                {/* Scrollable list of all suggestions */}

                <div className="auto-suggest-scroll">
                  {filteredCompanies.map((c) => (
                    <div
                      className="auto-suggest-option ghost-btn"
                      key={c.id}
                      onMouseDown={() => selectSuggestedCompany(c)}
                    >
                      <p>{c.companyName}</p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="form-field">
          <label htmlFor="list">List</label>
          <select id="list" value={listId} onChange={(e) => setListId(e.target.value)}>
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
          <span className="input-with-counter">
            <input
              id="jobTitle"
              type="text"
              value={jobTitle}
              maxLength={60}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="e.g. Frontend Developer"
            />
            <span className="detail-muted detail-empty char-counter">
              {jobTitle.length} / 60
            </span>
          </span>
        </div>

        <div className="form-field">
          <label htmlFor="postingText">Job Description</label>
          <textarea
            id="postingText"
            value={postingText}
            onChange={(e) => setPostingText(e.target.value)}
            placeholder="Paste the text of the job posting"
            rows={4}
          />
        </div>

        <div className="form-field">
          <label htmlFor="url">Link</label>
          <input
            id="url"
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://..."
          />
        </div>

        <h3 className="detail-section-title">Contact Person</h3>
        <div className="form-field">
          <label htmlFor="contactName">Contact Name</label>
          <span className="input-with-counter">
            <input
              id="contactName"
              type="text"
              value={contactName}
              maxLength={40}
              onChange={(e) => { setContactName(e.target.value); if (!contactNameFieldFocused) setContactNameFieldFocused(true)}}
              onFocus={() => {setContactNameFieldFocused(
                              filteredContacts.length > 1 ? true : filteredContacts[0]?.contactName !== contactName
                            );}}
              onBlur={() => setTimeout(() => setContactNameFieldFocused(false), 100)}
              placeholder="e.g. Jan"
            />
            <span className="detail-muted detail-empty char-counter">
              {contactName.length} / 40
            </span>
          </span>

          {contactNameFieldFocused && filteredContacts.length > 0 && (
            <>
              <div className="auto-suggest-dropdown">
                {/* Scrollable list of all suggestions */}

                <div className="auto-suggest-scroll">
                  {filteredContacts.map((c) => (
                    <div
                      className="auto-suggest-option ghost-btn"
                      key={c.id}
                      onMouseDown={() => selectSuggestedContact(c)}
                    >
                      <strong>{c.contactName}</strong>
                      <p className="detail-muted detail-empty">
                        {companyName && (companyName)}
                        {c.contactEmail && (
                          <>
                            <span className="detail-separator-small">·</span>
                            {`${c.contactEmail}`}
                          </>
                        )}
                        {c.contactPhoneNumber && (
                          <>
                            <span className="detail-separator-small">·</span>
                            {`${c.contactPhoneNumber}`}
                          </>
                        )}
                      </p>
                    </div>
                  ))}
                </div>
                
                { /*
                  +Add button, for when you don't want any of the suggestions
                  currently edited out
                  */
                }
                {
                  
                    /*contactName && (
                      <div
                        className="ghost-btn auto-suggest-option auto-suggest-add-btn"
                        onMouseDown={() => setContactNameFieldFocused(false)}
                      >
                        <p className="">
                          {`+ Add "${contactName}" as new contact`}
                        </p>
                      </div>

                      )
                    */
                  
                }
                
              </div>

              {/* Tooltip about details being auto-filled */}
              <p className="detail-muted detail-empty">Picking a contact fills in email and phone</p>
            </>
          )}
        </div>

        <div className="form-field">
          <label htmlFor="contactEmail">Email</label>
          <span className="input-with-counter">
            <input
              id="contactEmail"
              type="text"
              value={contactEmail}
              maxLength={40}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="e.g. jan@mail.com"
            />
            <span className="detail-muted detail-empty char-counter">
              {contactEmail.length} / 40
            </span>
          </span>
        </div>

        <div className="form-field">
          <label htmlFor="contactPhoneNumber">Phone Number</label>
          <span className="input-with-counter">
            <input
              id="contactPhoneNumber"
              type="text"
              value={contactPhoneNumber}
              maxLength={20}
              onChange={(e) => setContactPhoneNumber(e.target.value)}
              placeholder="e.g. +45 00 00 00 00"
            />
            <span className="detail-muted detail-empty char-counter">
              {contactPhoneNumber.length} / 20
            </span>
          </span>
        </div>

        <h3 className="detail-section-title">Extra</h3>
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
        <br/>

        <button type="submit" className="btn btn-primary">
          {isEditing ? "Save changes" : "Save application"}
        </button>
      </form>

      {isEditing && onDelete && (
        <button className="btn btn-danger delete-application" onClick={(e) => handleDeleteInput(e)}>
          Delete application
        </button>
      )}
    </aside>
  );
}
