import { useState, useEffect, useRef, useId } from "react";

const UNITS = ["days", "weeks"];

/**
 * "days / weeks" dropdown for the reminder settings. The menu opens
 * right under the field.
 *
 * Mouse: click the field to open, click an option to choose.
 * Keyboard: ↓, ↑, Enter or Space on the field opens it; ↑ ↓ move,
 * Enter or Space chooses, Escape closes, Tab closes and moves on.
 * Clicking anywhere else closes it too.
 *
 * @param {Object} props
 * @param {string} props.value - "days" or "weeks"
 * @param {Function} props.onChange - Called with the chosen unit
 * @param {string} props.label - What a screen reader says for this field
 */
export default function UnitSelect({ value, onChange, label }) {
  const [open, setOpen] = useState(false);
  // Which option the keyboard is on while the menu is open
  const [active, setActive] = useState(UNITS.indexOf(value));
  const wrapRef = useRef(null);
  const buttonRef = useRef(null);
  const listRef = useRef(null);
  const id = useId();

  // A click outside the field and its menu closes the menu
  useEffect(() => {
    if (!open) return;
    function closeOnOutsideClick(e) {
      if (!wrapRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, [open]);

  // When the menu opens, the keyboard goes into it
  useEffect(() => {
    if (open) listRef.current.focus();
  }, [open]);

  /** Open the menu, starting on the current choice */
  function openMenu() {
    setActive(UNITS.indexOf(value));
    setOpen(true);
  }

  /** Choose a unit, close the menu and go back to the field */
  function choose(unit) {
    onChange(unit);
    setOpen(false);
    buttonRef.current.focus();
  }

  function handleButtonKeyDown(e) {
    if (["ArrowDown", "ArrowUp"].includes(e.key)) {
      e.preventDefault();
      openMenu();
    }
  }

  function handleListKeyDown(e) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, UNITS.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      choose(UNITS[active]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      buttonRef.current.focus();
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  }

  return (
    <div className="unit-select" ref={wrapRef}>
      <button
        ref={buttonRef}
        type="button"
        className="unit-button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-label={`${label}: ${value}`}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={handleButtonKeyDown}
      >
        {value}
        <span className="unit-arrow" aria-hidden="true">▾</span>
      </button>

      {open && (
        <ul
          ref={listRef}
          id={`${id}-list`}
          className="unit-menu"
          role="listbox"
          tabIndex={-1}
          aria-label={label}
          aria-activedescendant={`${id}-${UNITS[active]}`}
          onKeyDown={handleListKeyDown}
        >
          {UNITS.map((unit, i) => (
            <li
              key={unit}
              id={`${id}-${unit}`}
              role="option"
              aria-selected={unit === value}
              className={i === active ? "unit-option unit-option--active" : "unit-option"}
              onMouseEnter={() => setActive(i)}
              onClick={() => choose(unit)}
            >
              <span className="unit-check" aria-hidden="true">
                {unit === value ? "✓" : ""}
              </span>
              {unit}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
