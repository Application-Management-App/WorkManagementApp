/**
 * Use arrow keys to move webpage focus
 * Focus moves between elligible HTML elements within the provided array, looping back around if enabled
 * Pagescroll jumps if focus moves out of sight
 * 
 * @param {KeyboardEvent} e 
 * @param {HTMLElement[]} elements Array of what html elements to select
 * @param {{ goVertical?: boolean, loop?: boolean }} [options]
 */
export function moveFocus(e, elements, { goVertical = false, loop = false }) {
  const nextKey = goVertical ? "ArrowDown" : "ArrowRight";
  const prevKey = goVertical ? "ArrowUp" : "ArrowLeft";

  if (e.key !== nextKey && e.key !== prevKey) return;

  const focusableElements = Array.from(elements).filter((el) => el && !el.disabled);
  if (focusableElements.length === 0) return;

  const indexOfCurrentFocus = focusableElements.indexOf(document.activeElement);  // Find the currently focused element inside focusableElements
  if (indexOfCurrentFocus === -1) return;

  e.preventDefault();

  const step = e.key === nextKey ? 1 : -1;
  let newIndex = indexOfCurrentFocus + step;

  if (loop) {
    newIndex = (newIndex + focusableElements.length) % focusableElements.length;
  } else {
    newIndex = Math.max(0, Math.min(focusableElements.length - 1, newIndex));
  }

  const moveFocusTo = focusableElements[newIndex];
  moveFocusTo.focus({ preventScroll: true });
  moveFocusTo.scrollIntoView({
    behavior: "auto",
    block: "nearest",
    inline: "nearest"
  })
}

/**
 * Checks if a mouse input happened on a focusable object
 * If not, prevent focus from changing
 * 
 * @param {MouseEvent} e 
 * @returns 
 */
export function mouseEventNearFocusable(e) {
  const nearestTarget = e.target.closest('button, input, textarea, select, a[href], [tabindex]:not([tabindex="-1"])');

  if (nearestTarget) return;   // Only prevent focus change if user clicked away from a focusable element

  e.preventDefault();
}