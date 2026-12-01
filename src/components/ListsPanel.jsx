import { useState } from "react";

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
 */
export default function ListsPanel({ lists, applications, onOpen, onCreate, onBack }) {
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
        <button key={list.id} className="card card-button" onClick={() => onOpen(list.id)}>
          <span>{list.name}</span>
          <span className="card-right">{countIn(list.id)} ›</span>
        </button>
      ))}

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
