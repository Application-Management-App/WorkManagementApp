import { useState } from "react";

/** "1 application" / "3 applications" */
const countText = (n) => `${n} application${n === 1 ? "" : "s"}`;

/**
 * One row on the lists screen: name and a meta line open the list;
 * extra controls (the initials) can sit before the ›.
 *
 * @param {Object} props
 * @param {string} props.name - List name
 * @param {string} props.meta - Line under the name, e.g. "2 applications"
 * @param {Function} props.onOpenRow - Open the list
 * @param {React.ReactNode} [props.children] - Extra controls in the row
 */
function ListRow({ name, meta, onOpenRow, children }) {
  return (
    <div className={`card list-card`}>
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
 * who each list is shared with (initials), and "Shared with me".
 * Sharing a list happens on the list page itself ("Share list").
 * The page title and back button live in the header band (DashboardPage).
 *
 * @param {Object} props
 * @param {Array<Object>} props.lists - The user's lists ({id, name, memberNames})
 * @param {Array<Object>} props.applications - The user's applications, for the counts
 * @param {Function} props.onOpen - Called with a list id or null for all applications
 * @param {Function} props.onCreate - Called with the name of a new list
 * @param {Array<Object>} props.sharedLists - Lists others shared with me ({id, name, ownerName})
 * @param {Function} props.onOpenShared - Called with a shared list to view it
 */
export default function ListsPanel({ lists, applications, onOpen, onCreate, sharedLists = [], onOpenShared }) {
  const [showNew, setShowNew] = useState(false);
  const [newName, setNewName] = useState("");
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
      setShowNew(false);
    } catch (err) {
      setError(err.message);
    }
  }
  
  const unsortedList = lists.find((list) => list.isDefault);
  const remainingCustomLists = lists.filter((list) => !list.isDefault);

  console.log(lists);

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
            <span className="input-with-counter">
              <input
                id="newList"
                type="text"
                value={newName}
                maxLength={60}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Design jobs"
                aria-invalid={error ? "true" : "false"}
              />
              <span className="detail-muted detail-empty char-counter">
                {newName.length} / 60
              </span>
            </span>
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
      <div className="card-container">
        <ListRow name="All applications" meta={countText(applications.length)} onOpenRow={() => onOpen(null)} />
        {unsortedList && (
          <ListRow name={unsortedList.name} meta={countText(countIn(unsortedList.id))} onOpenRow={() => onOpen(unsortedList.id)} />
        )}
      </div>
      
      <div className="card-container">
        {remainingCustomLists.map((list) => (
          <ListRow
            key={list.id}
            name={list.name}
            meta={countText(countIn(list.id))}
            onOpenRow={() => onOpen(list.id)}
          >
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
          </ListRow>
        ))}
      </div>
      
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
