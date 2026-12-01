import Parse from "./parse.js";

/**
 * Turn a Parse List object into a plain object for React state.
 *
 * @param {Parse.Object} list
 * @returns {{id: string, name: string}}
 */
function toPlainList(list) {
  return { id: list.id, name: list.get("name") };
}

/**
 * Fetch the lists the logged-in user owns, sorted by name.
 *
 * @returns {Promise<Array<{id: string, name: string}>>}
 */
export async function getMyLists() {
  const query = new Parse.Query("List");
  query.equalTo("owner", Parse.User.current());
  query.ascending("name");
  const results = await query.find();
  return results.map(toPlainList);
}

/**
 * Create a new list owned by the logged-in user.
 * Like applications, only the owner may read and change it (ACL).
 *
 * @param {string} name - Name of the new list
 * @returns {Promise<{id: string, name: string}>}
 */
export async function createList(name) {
  const List = Parse.Object.extend("List");
  const list = new List();
  const owner = Parse.User.current();

  list.set("name", name);
  list.set("owner", owner);
  list.setACL(new Parse.ACL(owner));

  const saved = await list.save();
  return toPlainList(saved);
}
