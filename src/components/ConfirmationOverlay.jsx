import { useState, useEffect } from "react";

export default function ConfirmationOverlay({isShown, title, message, cancelText, confirmText, onConfirm, onCancel, onSaveThenConfirm}) {
  //if (!isShown) return null;

  return (
    <div className="overlay-backdrop" onClick={(e) => {e.stopPropagation(); onCancel}}>
      <div className="overlay-panel" onClick={(e) => e.stopPropagation()}>
        <h3 className="section-title text-overlay-title">{title}</h3>
        <p className="text-label">{message}</p>

        <div className="overlay-options">
          <button className="btn btn-secondary cancel-action">{cancelText}</button>
          <button className="btn btn-primary confirm-action">{confirmText}</button>
        </div>
      </div>
    </div>
  )
}