/**
 * Card component displaying a single application in the sidebar list.
 * Shows company name, job title, and a colour-coded status tag.
 * Highlights when selected via the card-selected CSS class.
 *
 * @param {Object} props
 * @param {Object} props.application - Application data object
 * @param {boolean} props.isSelected - Whether this card is currently active
 * @param {Function} props.onSelect - Callback when the card is clicked
 */
export default function ApplicationCard({ application, isSelected, onSelect, showListName }) {
  const statusClass = `status-${application.status.toLowerCase()}`;

  return (
    <button
      className={`card card-button${isSelected ? " card-selected" : ""}`}
      onClick={() => onSelect(application)}
    >
      <span className="card-main">
        <span className="card-company">
          {application.company.get("companyName")}
        </span>
        <span className="card-meta">
          {application.jobTitle && <span>{application.jobTitle}</span>}
          {showListName && <span className="card-list">{application.listName || "Unsorted"}</span>}
        </span>
      </span>
      <span className="card-right">
        <span className={`status-tag ${statusClass}`}>{application.status}</span>
        <span className="arrow" aria-hidden="true">›</span>
      </span>
    </button>
  );
}
