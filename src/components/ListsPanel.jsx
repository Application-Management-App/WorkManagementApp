import { useState } from "react";
import ShareBox from "./ShareBox.jsx";

/**
 * "My lists" screen: all lists of the logged-in user, how many applications
 * each one has, and a small form to create a new list.
 * Opening a list tells the dashboard to show only that list's applications.
 *
 * @param {Object} props
 * @param {Array<Object>} props.lists - The user's lists ({id, name})
 * @param {Array<Object>} props.applications - The user's applications, for the counts
 * @param {Function} props.onOpen - Called with a list id, "unsorted", or null for all
 * @param {Function} props.onCreate - Called with the name of a new list
 * @param {Function} props.onBack - Back to the start screen
 * @param {Array<Object>} props.sharedLists - Lists others shared with me ({id, name, ownerName})
 * @param {Function} props.onOpenShared - Called with a shared list to view it
 * @param {Function} [props.onSharingChanged] - Called after sharing or stopping, to reload lists
 */
export default function ListsPanel({ lists, applications, onOpen, onCreate, onBack, sharedLists = [], onOpenShared, onSharingChanged }) {
  const [newName, setNewName] = useState("");
  // Which list's sharing settings are open (only one at a time)
  const [shareOpenId, setShareOpenId] = useState(null);
  const [error, setError] = useState("");

  const countIn = (listId) => applications.filter((a) => a.listId === listId).length;

  /** Validate the name, then let the dashboard create the list */
  async function handleCreate(e) {
    e.preventDefault();
    setError("");
    if (newName.trim() === "") {
      setError("Give the list a name.");
      return;
    }
    try {
      await onCreate(newName.trim());
      setNewName("");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main className="dashboard">
      <button className="ghost-btn" onClick={onBack}>
        ‹ All applications
      </button>
      <div className="dashboard-header">
        <h2>My lists</h2>
      </div>

      <button className="card card-button" onClick={() => onOpen(null)}>
        <span>All applications</span>
        <span className="card-right">{applications.length} ›</span>
      </button>
      <button className="card card-button" onClick={() => onOpen("unsorted")}>
        <span>Unsorted</span>
        <span className="card-right">{countIn(null)} ›</span>
      </button>
      {lists.map((list) => (
        <div key={list.id} className="list-row">
          <div className="list-row-main">
            <button className="card card-button" onClick={() => onOpen(list.id)}>
              <span>{list.name}</span>
              <span className="card-right">
                {list.memberNames?.length > 0 && (
                  <span className="avatars" title={`Shared with ${list.memberNames.join(", ")}`}>
                    {list.memberNames.map((name) => (
                      <span key={name} className="avatar" aria-hidden="true">
                        {name.charAt(0).toUpperCase()}
                      </span>
                    ))}
                    <span className="visually-hidden">
                      Shared with {list.memberNames.join(", ")}
                    </span>
                  </span>
                )}
                {countIn(list.id)} ›
              </span>
            </button>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => setShareOpenId(shareOpenId === list.id ? null : list.id)}
            >
              {shareOpenId === list.id ? "Done" : "Share"}
            </button>
          </div>
          {shareOpenId === list.id && <ShareBox list={list} onChange={onSharingChanged} />}
        </div>
      ))}

      <h3>Shared with me</h3>
      {sharedLists.length === 0 ? (
        <p className="detail-muted">Nobody has shared a list with you yet.</p>
      ) : (
        sharedLists.map((list) => (
          <button key={list.id} className="card card-button" onClick={() => onOpenShared(list)}>
            <span>
              {list.name} <span className="card-list">from {list.ownerName}</span>
            </span>
            <span className="card-right">›</span>
          </button>
        ))
      )}

      <form className="add-app-form" onSubmit={handleCreate}>
        <div className="form-field">
          <label htmlFor="newList">New list</label>
          <input
            id="newList"
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="e.g. Design jobs"
          />
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn btn-primary">
          Create list
        </button>
      </form>
    </main>
  );
}
