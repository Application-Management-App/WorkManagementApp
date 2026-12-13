import { useState, useEffect } from "react";
import DashboardPage from "./pages/DashboardPage.jsx";
import AuthPage from "./pages/AuthPage.jsx";
import { currentUser, logOut } from "./services/authService.js";
import { mouseEventNearFocusable } from "./services/moveFocus.js";

/**
 * Root component. It owns the "who is logged in" state:
 * nobody logged in shows the log-in screen, otherwise the dashboard.
 */
export default function App() {
  // Start with whoever is still logged in from last time (Parse keeps the session)
  const [user, setUser] = useState(currentUser());

  /**
   * Handles listeners for "MouseUp" events
   * Checks if the mouseEvent was near a focusable element (prevents changing focus if false)
   */
  useEffect(() => {
    document.addEventListener("mousedown", mouseEventNearFocusable);
    document.addEventListener("pointerdown", mouseEventNearFocusable);

    return () => {
      document.removeEventListener("mousedown", mouseEventNearFocusable);
      document.removeEventListener("pointerdown", mouseEventNearFocusable);
    }
  }, [])

  /** Log out, then forget the user so the log-in screen shows again */
  async function handleLogout() {
    try {
      await logOut();
    } catch (err) {
      // The session may already be invalid; we log out locally anyway
      console.error("Log out failed:", err);
    }
    setUser(null);
  }

  // Early return: without a user, nothing else of the app is shown
  if (!user) {
    return <AuthPage onAuthenticated={setUser} />;
  }

  // key={user.id}: a different user gets a fresh dashboard, so no data
  // from the previous user stays on screen
  return <DashboardPage key={user.id} user={user} onLogout={handleLogout} />;
}
