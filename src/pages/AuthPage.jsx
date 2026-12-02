import { useState } from "react";
import { signUp, logIn } from "../services/authService.js";

/**
 * Log-in and sign-up screen, shown when nobody is logged in.
 * After a successful log-in or sign-up it hands the user to App
 * through onAuthenticated, because App owns the "who is logged in" state.
 *
 * @param {Object} props
 * @param {Function} props.onAuthenticated - Called with the logged-in user
 */
export default function AuthPage({ onAuthenticated }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  /** Log in an existing user (runs when the form is submitted) */
  async function handleLogIn(e) {
    e.preventDefault();
    setError("");
    try {
      const user = await logIn(username.trim(), password);
      onAuthenticated(user);
    } catch (err) {
      setError(err.message);
    }
  }

  /** Create a new account and log it in */
  async function handleSignUp() {
    setError("");
    if (username.trim() === "" || password === "") {
      setError("Fill in a username and a password to create an account.");
      return;
    }
    try {
      const user = await signUp(username.trim(), password);
      onAuthenticated(user);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main className="auth-page">
      <h1>Job hunt, sorted.</h1>
      <form className="add-app-form" onSubmit={handleLogIn}>
        <div className="form-field">
          <label htmlFor="username">Username</label>
          <input
            id="username"
            type="text"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </div>
        <div className="form-field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="btn btn-primary">
          Log in
        </button>
        <button type="button" className="btn btn-secondary" onClick={handleSignUp}>
          Create account
        </button>
      </form>
    </main>
  );
}
