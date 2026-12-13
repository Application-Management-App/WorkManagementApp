import { useRef, useId, useEffect } from "react";
import { moveFocus } from "../services/moveFocus";

/**
 * 
 * @param {string} title
 * @param {string} message 
 * @param {string} cancelText     // Text on button to cancel
 * @param {Function} onCancel
 * @param {string} confirmText    // Text on button to confirm
 * @param {Function} onConfirm
 * @param {string} secondaryConfirmText    // Text on the secondary confirm btn
 * @param {Function} onSecondaryConfirm
 * @returns 
 */
export default function ConfirmationOverlay({title, msg, cancelText, onCancel, confirmText, onConfirm}) {
  const cancelBtnRef = useRef(null);
  const confirmBtnRef = useRef(null);
  // Ids that tell screen readers which text is the question and which the explanation
  const titleId = useId();
  const msgId = useId();

  // Escape closes the question from anywhere, also when no button has focus (like the share card)
  useEffect(() => {
    function closeOnEscape(e) {
      if (e.key === "Escape") onCancel(e);
    }
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [onCancel]);

  return (
    <div className="overlay-backdrop" onClick={(e) => {onCancel(e)}}>
      <div
        className="overlay-panel"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={msgId}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id={titleId} className="section-title text-overlay-title">{title}</h3>
        <p id={msgId} className="text-label">{msg}</p>

        <div className="overlay-options" onKeyDown={(e) => {
          moveFocus(e, [cancelBtnRef.current, confirmBtnRef.current], false)
        }}>
          {/* Cancel action */}
          {onCancel && (
            <button
              ref={cancelBtnRef}
              className="btn btn-secondary cancel-action" 
              onClick={onCancel}
              autoFocus // Start on the safe choice, so Enter does not delete
            >
              {cancelText}
            </button>
          )}

          {/* Confirm action */}
          {onConfirm && (
            <button 
              ref={confirmBtnRef}
              className="btn btn-secondary btn-delete confirm-action" 
              onClick={onConfirm}
            >
              {confirmText}
            </button>
          )}
          
        </div>
      </div>
    </div>
  )
}