import { useState, useEffect } from "react";

/**
 * 
 * @param {string} title
 * @param {string} message 
 * @param {string} cancelText     // Text on button to cancel
 * @param {string} confirmText    // Text on button to confirm
 * @param {Function} onConfirm
 * @param {Function} onCancel
 * @returns 
 */
export default function ConfirmationOverlay({title, message, cancelText, confirmText, onConfirm, onCancel}) {
  
  return (
    <div className="overlay-backdrop" onClick={(e) => {onCancel(e)}}>
      <div className="overlay-panel" onClick={(e) => e.stopPropagation()}>
        <h3 className="section-title text-overlay-title">{title}</h3>
        <p className="text-label">{message}</p>

        <div className="overlay-options">
          <button className="btn btn-secondary cancel-action" onClick={onCancel}>{cancelText}</button>
          <button className="btn btn-primary confirm-action" onClick={onConfirm}>{confirmText}</button>
        </div>
      </div>
    </div>
  )
}