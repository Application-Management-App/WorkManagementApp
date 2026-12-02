import { useState, useEffect } from "react";
import { getMembers, shareList, stopSharing } from "../services/listService.js";

/**
 * Sharing settings for one list, shown under its row (wireframe 04b0):
 * share by exact username, who it is shared with, "Stop sharing".
 * It closes with "Done" in the list row.
 *
 * @param {Object} props
 * @param {{id: string, name: string}} props.list - The list to share
 * @param {Function} [props.onChange] - Called after sharing or stopping
 */
export default function ShareBox({ list, onChange }) {
  const [members, setMembers] = useState([]);
  const [username, setUsername] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getMembers(list.id)
      .then(setMembers)
      .catch((err) => setError(err.message));
  }, [list.id]);

  /** Share with the typed username, then reload the members */
  async function handleShare(e) {
    e.preventDefault();
    setError("");
    if (username.trim() === "") {
      setError("Type the exact username of the person.");
      return;
    }
    setBusy(true);
    try {
      await shareList(list.id, username);
      setUsername("");
      setMembers(await getMembers(list.id));
      onChange?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  /** Stop sharing with one member, then reload the members */
  async function handleStop(userId) {
    setError("");
    setBusy(true);
    try {
      await stopSharing(list.id, userId);
      setMembers(await getMembers(list.id));
      onChange?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="share-box">
      <h3>Sharing "{list.name}"</h3>
      <form className="share-form" onSubmit={handleShare}>
        <div className="form-field">
          <label htmlFor={`share-${list.id}`}>Username of the person</label>
          <div className="share-input-row">
            <input
              id={`share-${list.id}`}
              type="text"
              autoComplete="off"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              aria-invalid={error ? "true" : "false"}
            />
            <button type="submit" className="btn btn-primary" disabled={busy}>
              Share
            </button>
          </div>
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
      </form>
      <p className="text-meta">
        They can see the list and its applications and give feedback, but not change anything.
      </p>

      {members.length === 0 ? (
        <p className="text-meta">Not shared with anyone yet.</p>
      ) : (
        <>
          <h4 className="text-label">Shared with ({members.length})</h4>
          <ul className="member-list">
            {members.map((m) => (
              <li key={m.userId} className="member-row">
                <span>{m.username}</span>
                <button className="btn btn-danger" onClick={() => handleStop(m.userId)} disabled={busy}>
                  Stop sharing
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

    </div>
  );
}
