import { useState, useEffect } from "react";
import { getMembers, shareList, stopSharing } from "../services/listService.js";

/**
 * Sharing settings for one list: who it is shared with, a field to
 * share it with someone by exact username, and "Stop sharing".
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
      <form className="add-app-form" onSubmit={handleShare}>
        <div className="form-field">
          <label htmlFor={`share-${list.id}`}>Share "{list.name}" with (exact username)</label>
          <input
            id={`share-${list.id}`}
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </div>
        <p className="detail-muted">
          They can see the list and its applications, but not change anything.
        </p>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
          Share
        </button>
      </form>

      {members.length === 0 ? (
        <p className="detail-muted">Not shared with anyone yet.</p>
      ) : (
        <ul className="member-list">
          {members.map((m) => (
            <li key={m.userId} className="member-row">
              <span>{m.username}</span>
              <button className="ghost-btn" onClick={() => handleStop(m.userId)} disabled={busy}>
                Stop sharing
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
