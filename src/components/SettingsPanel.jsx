/**
 * Settings screen (wireframe 07). For now only the account:
 * who is logged in, and logging out. Reminder settings come later (R2).
 *
 * @param {Object} props
 * @param {string} props.username - The logged-in user's name
 * @param {Function} props.onLogout - Log out
 */
export default function SettingsPanel({ username, onLogout }) {
  return (
    <main className="dashboard">
      <h2 className="section-title">Account</h2>
      <div className="card settings-card">
        <p>
          Logged in as <strong>{username}</strong>
        </p>
        <button className="btn btn-secondary" onClick={onLogout}>
          Log out
        </button>
      </div>
    </main>
  );
}
