import { useState } from "react";
import ShareBox from "./ShareBox.jsx";

/** "1 application" / "3 applications" */
const countText = (n) => `${n} application${n === 1 ? "" : "s"}`;

/**
 * One row on the lists screen: name and a meta line open the list;
 * extra controls (initials, Share) can sit before the ›.
 *
 * @param {Object} props
 * @param {string} props.name - List name
 * @param {string} props.meta - Line under the name, e.g. "2 applications"
 * @param {Function} props.onOpenRow - Open the list
 * @param {React.ReactNode} [props.children] - Extra controls in the row
 */
function ListRow({ name, meta, onOpenRow, children }) {
  return (
    <div className="card list-card">
      <button className="list-open" onClick={onOpenRow}>
        <span className="list-name">{name}</span>
        <span className="text-meta">{meta}</span>
      </button>
      {children}
      <span className="arrow" aria-hidden="true">›</span>
    </div>
  );
}

/**
 * "My lists" screen (wireframe 04): + New list, all lists with their counts,
 * who each list is shared with, "Share" in the row, and "Shared with me".
 * The page title and back button live in the header band (DashboardPage).
 *
 * @param {Object} props
 * @param {Array<Object>} props.lists - The user's lists ({id, name, memberNames})
 * @param {Array<Object>} props.applications - The user's applications, for the counts
 * @param {Function} props.onOpen - Called with a list id, "unsorted", or null for all
 * @param {Function} props.onCreate - Called with the name of a new list
 * @param {Array<Object>} props.sharedLists - Lists others shared with me ({id, name, ownerName})
 * @param {Function} props.onOpenShared - Called with a shared list to view it
 * @param {Function} [props.onSharingChanged] - Called after sharing or stopping, to reload lists
 */
export default function ListsPanel({ lists, applications, onOpen, onCreate, sharedLists = [], onOpenShared, onSharingChanged }) {
  const [showNew, setShowNew] = useState(false);
  const [newName, setNewName] = useState("");
  const [error, setError] = useState("");
  // Which list's sharing settings are open (only one at a time)
  const [shareOpenId, setShareOpenId] = useState(null);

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
      setShowNew(false);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main className="dashboard">
      <div className="section-header">
        <h2 className="section-title">My lists</h2>
        {!showNew && (
          <button className="btn btn-primary" onClick={() => setShowNew(true)}>
            + New list
          </button>
        )}
      </div>
      {showNew && (
        <form className="new-list-form" onSubmit={handleCreate}>
          <div className="form-field">
            <label htmlFor="newList">Name of the new list</label>
            <input
              id="newList"
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Design jobs"
              aria-invalid={error ? "true" : "false"}
            />
          </div>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="button-row">
            <button type="submit" className="btn btn-primary">Create list</button>
            <button type="button" className="btn btn-secondary" onClick={() => setShowNew(false)}>
              Cancel
            </button>
          </div>
        </form>
      )}
      <ListRow name="All applications" meta={countText(applications.length)} onOpenRow={() => onOpen(null)} />
      <ListRow name="Unsorted" meta={countText(countIn(null))} onOpenRow={() => onOpen("unsorted")} />
      {lists.map((list) => (
        <div key={list.id}>
          <ListRow name={list.name} meta={countText(countIn(list.id))} onOpenRow={() => onOpen(list.id)}>
            {list.memberNames?.length > 0 && (
              <span className="avatars" title={`Shared with ${list.memberNames.join(", ")}`}>
                {list.memberNames.map((name) => (
                  <span key={name} className="avatar" aria-hidden="true">
                    {name.charAt(0).toUpperCase()}
                  </span>
                ))}
                <span className="visually-hidden">Shared with {list.memberNames.join(", ")}</span>
              </span>
            )}
            <button
              className="ghost-btn list-share"
              aria-expanded={shareOpenId === list.id}
              onClick={() => setShareOpenId(shareOpenId === list.id ? null : list.id)}
            >
              {shareOpenId === list.id ? "Done" : "Share"}
            </button>
          </ListRow>
          {shareOpenId === list.id && (
            <ShareBox list={list} onChange={onSharingChanged} />
          )}
        </div>
      ))}

      <h2 className="section-title">Shared with me</h2>
      {sharedLists.length === 0 ? (
        <p className="text-meta">Nobody has shared a list with you yet.</p>
      ) : (
        sharedLists.map((list) => (
          <ListRow
            key={list.id}
            name={list.name}
            meta={`From ${list.ownerName}`}
            onOpenRow={() => onOpenShared(list)}
          />
        ))
      )}
    </main>
  );
}
