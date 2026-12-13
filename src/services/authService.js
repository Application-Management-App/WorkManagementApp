import Parse from "./parse.js";
import { createList, findUnsortedList } from "./listService.js";

/**
 * Check if the user has the "Unsorted" list
 * If not, create one for them
 */
async function createDefaultList() {
  const hasUnsorted = await findUnsortedList();
  console.log(hasUnsorted);
  if (!hasUnsorted) createList("Unsorted", true);
}

/**
 * Register a new user account via Parse authentication.
 *
 * @param {string} username - Desired username
 * @param {string} password - Desired password
 * @returns {Promise<Object>} Object with id and username
 */
export async function signUp(username, password) {
  const user = await Parse.User.signUp(username, password, {});

  // A new user's row is private. Make it readable, so other users can
  // find this user by username when they share a list. Only the user
  // can still change it.
  const acl = new Parse.ACL(user);
  acl.setPublicReadAccess(true);
  user.setACL(acl);
  await user.save();

  createDefaultList();
  
  return { id: user.id, username: user.get("username") };
}

/**
 * Log in an existing user via Parse authentication.
 *
 * @param {string} username - Account username
 * @param {string} password - Account password
 * @returns {Promise<Object>} Object with id and username
 */
export async function logIn(username, password) {
  const user = await Parse.User.logIn(username, password);

  createDefaultList();

  return { id: user.id, username: user.get("username") };
}

/**
 * Log out the currently authenticated user.
 * Clears the Parse session token from local storage.
 */
export async function logOut() {
  await Parse.User.logOut();
}

/**
 * Get the currently logged-in user, if any.
 *
 * @returns {Object|null} User object with id and username, or null
 */
export function currentUser() {
  const user = Parse.User.current();
  if (!user) return null;
  return { id: user.id, username: user.get("username") };
}
