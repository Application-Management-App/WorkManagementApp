import { useEffect } from "react";

/**
 * A short message at the bottom of the screen that goes away by itself
 * after a few seconds, or with the × button.
 *
 * @param {Object} props
 * @param {string} props.message - The text to show
 * @param {Function} props.onClose - Called when the toast should go away
 */
export default function Toast({ message, onClose }) {
  // Hide after 5 seconds; a new message starts the time again
  useEffect(() => {
    const timer = setTimeout(onClose, 5000);
    return () => clearTimeout(timer);
  }, [message, onClose]);

  return (
    <div className="toast" role="status" aria-live="polite">
      <p>{message}</p>
      <button type="button" className="ghost-btn toast-close" onClick={onClose} aria-label="Close message">
        ×
      </button>
    </div>
  );
}
