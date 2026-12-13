import { useState } from "react";
import UnitSelect from "./UnitSelect.jsx";

/**
 * The three reminder rules on the Settings screen (wireframe 07).
 * "Follow up" groups the two follow-up rules under one heading.
 */
const RULES = {
  deadline: { id: "deadline", text: "before the deadline" },
  followUpAfterDeadline: { id: "followUpDeadline", text: "after the deadline" },
  followUpAfterSent: { id: "followUpSent", text: "after sending, if there is no deadline" },
};

/**
 * One rule: number, days/weeks, and what it means.
 *
 * @param {Object} props
 * @param {string} props.id - Base for the element ids
 * @param {string} props.label - What a screen reader says for this rule
 * @param {{amount: string, unit: string}} props.value - Current form value
 * @param {Function} props.onChange - Called with the new {amount, unit}
 * @param {string} props.text - Explanation after the fields
 * @param {boolean} props.invalid - Show the number as wrong
 */
function RuleRow({ id, label, value, onChange, text, invalid }) {
  return (
    <div className="rule-row">
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min="1"
        max="365"
        step="1"
        value={value.amount}
        onChange={(e) => onChange({ ...value, amount: e.target.value })}
        aria-label={`${label}: number`}
        aria-invalid={invalid ? "true" : "false"}
        aria-describedby={invalid ? `${id}-error` : `${id}-text`}
      />
      <UnitSelect
        value={value.unit}
        onChange={(unit) => onChange({ ...value, unit })}
        label={`${label}: days or weeks`}
      />
      <span id={`${id}-text`} className="rule-text">
        {text}
      </span>
    </div>
  );
}

/** A whole number from 1 to 365, or null */
function parseAmount(text) {
  const n = Number(text);
  return Number.isInteger(n) && n >= 1 && n <= 365 ? n : null;
}

/**
 * Settings screen (wireframe 07): the reminder settings
 * (Customize Reminder Settings, R2) and the account.
 *
 * @param {Object} props
 * @param {string} props.username - The logged-in user's name
 * @param {Function} props.onLogout - Log out
 * @param {Object} props.settings - Current reminder settings
 *   {deadline, followUpAfterDeadline, followUpAfterSent}, each {amount, unit}
 * @param {Function} props.onSave - Save new settings; may throw
 */
export default function SettingsPanel({ username, onLogout, settings, onSave }) {
  // The fields hold text while typing ("" or "1"), so the numbers are
  // only checked when saving
  const [form, setForm] = useState(() => ({
    deadline: { amount: String(settings.deadline.amount), unit: settings.deadline.unit },
    followUpAfterDeadline: {
      amount: String(settings.followUpAfterDeadline.amount),
      unit: settings.followUpAfterDeadline.unit,
    },
    followUpAfterSent: {
      amount: String(settings.followUpAfterSent.amount),
      unit: settings.followUpAfterSent.unit,
    },
  }));
  // Which rules have a wrong number (after pressing Save)
  const [invalid, setInvalid] = useState([]);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  /** Change one rule, and hide "Saved" because there are unsaved changes */
  function update(field, value) {
    setForm({ ...form, [field]: value });
    setSaved(false);
  }

  /** Check the numbers, then save */
  async function handleSave(e) {
    e.preventDefault();
    setError("");
    setSaved(false);

    const wrong = Object.keys(form).filter((field) => parseAmount(form[field].amount) === null);
    setInvalid(wrong);
    if (wrong.length > 0) return;

    const newSettings = {};
    for (const field of Object.keys(form)) {
      newSettings[field] = { amount: parseAmount(form[field].amount), unit: form[field].unit };
    }

    setBusy(true);
    try {
      await onSave(newSettings);
      setSaved(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  /** The error line under a rule with a wrong number */
  const errorFor = (field) =>
    invalid.includes(field) && (
      <p id={`${RULES[field].id}-error`} className="form-error" role="alert">
        Use a whole number from 1 to 365.
      </p>
    );

  return (
    <main className="dashboard">
      <h2 className="section-title">Reminders</h2>
      <form className="settings-form" onSubmit={handleSave} noValidate>
        <fieldset className="rule">
          <legend>Deadline reminder</legend>
          <RuleRow
            {...RULES.deadline}
            label="Deadline reminder"
            value={form.deadline}
            onChange={(v) => update("deadline", v)}
            invalid={invalid.includes("deadline")}
          />
          {errorFor("deadline")}
        </fieldset>

        <fieldset className="rule">
          <legend>Follow up</legend>
          <RuleRow
            {...RULES.followUpAfterDeadline}
            label="Follow up after the deadline"
            value={form.followUpAfterDeadline}
            onChange={(v) => update("followUpAfterDeadline", v)}
            invalid={invalid.includes("followUpAfterDeadline")}
          />
          {errorFor("followUpAfterDeadline")}
          <RuleRow
            {...RULES.followUpAfterSent}
            label="Follow up after sending"
            value={form.followUpAfterSent}
            onChange={(v) => update("followUpAfterSent", v)}
            invalid={invalid.includes("followUpAfterSent")}
          />
          {errorFor("followUpAfterSent")}
        </fieldset>

        <p className="settings-note">
          These settings apply to all your applications. Saving recalculates all existing reminders.
        </p>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        {saved && (
          <p className="saved-msg" role="status">
            ✓ Saved. Your reminders are updated.
          </p>
        )}
        <button type="submit" className="btn btn-primary settings-save" disabled={busy}>
          {busy ? "Saving..." : "Save"}
        </button>
      </form>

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
