import { useState, useEffect } from "react";
import Parse from "../services/parse.js";
import { getMembers, shareList, stopSharing } from "../services/listService.js";

/**
 * Share card for one list, shown as a pop-up over the list page
 * (wireframes 05f and 05f2): share by exact username, who it is shared
 * with, and "Stop sharing". It closes with the × in the corner, Escape,
 * or a click on the dimmed background.
 *
 * @param {Object} props
 * @param {{id: string, name: string}} props.list - The list to share
 * @param {Function} [props.onChange] - Called after sharing or stopping
 * @param {Function} [props.onToast] - Show a short message at the bottom of the screen
 * @param {Function} props.onClose - Close the pop-up
 */
export default function ShareBox({ list, onChange, onClose, onToast }) {
  const [members, setMembers] = useState([]);
  const [username, setUsername] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getMembers(list.id)
      .then(setMembers)
      .catch((err) => setError(err.message));
  }, [list.id]);

  // Escape closes the pop-up, like the × button
  useEffect(() => {
    function closeOnEscape(e) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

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
      // Already shared with this person: the server says no, shown as a toast
      if (err.code === Parse.Error.DUPLICATE_VALUE && onToast) {
        setUsername("");
        onToast(err.message);
      } else {
        setError(err.message);
      }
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
    // The dimmed background: a click on it (not on the card) closes the pop-up
    <div
      className="overlay-backdrop share-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        className="share-box share-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={`share-title-${list.id}`}
      >
        <div className="share-box-header">
          <h3 id={`share-title-${list.id}`}>Sharing "{list.name}"</h3>
          <button
            type="button"
            className="ghost-btn share-close"
            onClick={onClose}
            aria-label="Close sharing"
          >
            ×
          </button>
        </div>

        <form className="share-form" onSubmit={handleShare}>
          <div className="form-field">
            <label htmlFor={`share-${list.id}`}>Username of the person</label>
            <div className="share-input-row">
              <input
                id={`share-${list.id}`}
                type="text"
                autoComplete="off"
                autoFocus
                placeholder="Username"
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

        <div className="share-members">
          {members.length === 0 ? (
            <p className="text-meta">Not shared with anyone yet.</p>
          ) : (
            <>
              <h4 className="text-label">Shared with ({members.length})</h4>
              <ul className="member-list">
                {members.map((m) => (
                  <li key={m.userId} className="member-row">
                    <span>{m.username}</span>
                    <button
                      className="btn btn-danger"
                      onClick={() => handleStop(m.userId)}
                      disabled={busy}
                    >
                      Stop sharing
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
