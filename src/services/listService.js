import parse from "parse";
import Parse from "./parse.js";

/**
 * Turn a Parse List object into a plain object for React state.
 *
 * @param {Parse.Object} list
 * @returns {{id: string, name: string}}
 */
function toPlainList(list) {
  return { id: list.id, name: list.get("name"), isDefault: list.get("isDefault") };
}

/**
 * Fetch the lists the logged-in user owns, sorted by name,
 * each with the usernames it is shared with.
 *
 * @returns {Promise<Array<{id: string, name: string, memberNames: string[], isDefault: boolean}>>}
 */
export async function getMyLists() {
  const query = new Parse.Query("List");
  query.equalTo("owner", Parse.User.current());
  query.ascending("name");
  const results = await query.find();

  // One query for all memberships of my lists, instead of one per list
  const memberships = results.length
    ? await new Parse.Query("ListMember").containedIn("list", results).include("user").find()
    : [];

  return results.map((list) => ({
    ...toPlainList(list),
    memberNames: memberships
      .filter((m) => m.get("list").id === list.id)
      .map((m) => m.get("user").get("username")),
  }));
}

/**
 * Find the user's default list "Unsorted"
 * 
 * @returns 
 */
export async function findUnsortedList() {
  const owner = Parse.User.current();

  if (!owner) return null;

  const List = Parse.Object.extend("List");
  const query = new Parse.Query(List);

  query.equalTo("owner", owner);
  query.equalTo("isDefault", true);   // The default list is "Unsorted"

  const unsortedList = await query.first();

  return unsortedList || null;
}

/**
 * Create a new list owned by the logged-in user.
 * Like applications, only the owner may read and change it (ACL).
 *
 * @param {string} name - Name of the new list
 * @param {boolean} [isDefault=false] 
 * @returns {Promise<{id: string, name: string}>}
 */
export async function createList(name, isDefault = false) {
  const List = Parse.Object.extend("List");
  const list = new List();
  const owner = Parse.User.current();

  list.set("name", name);
  list.set("owner", owner);
  list.set("isDefault", isDefault);
  list.setACL(new Parse.ACL(owner));

  const saved = await list.save();
  return toPlainList(saved);
}


/**
 * Delete the list
 * Relocates all applications inside this list to the "Unsorted" list
 * then destroys the list.
 *
 * @param {string} listId - Parse object ID of the list to delete
 */
export async function deleteList(listId) {
  // Find and move all applications
  const Application = Parse.Object.extend("Application");
  const appQuery = new Parse.Query(Application);
  appQuery.equalTo("list", listId);
  const applications = await appQuery.find();

  if (applications.length > 0) {
    const unsortedList = findUnsortedList();
    applications.forEach((app) => {
      app.set("list", unsortedList.id);
    })
    await Parse.Object.saveAll(applications);
  }

  // Delete list
  const List = Parse.Object.extend("List");
  const listQuery = new Parse.Query(List);
  const list = await listQuery.get(listId);

  const members = await getMembers(listId);
  await Promise.all(members.map((m) => stopSharing(listId, m.userId)));   // Stop sharing list with everyone

  await list.destroy();
}

/**
 * 
 * @param {string} listId 
 * @param {string} newName 
 * @returns 
 */
export async function updateList(listId, newName) {
  const List = Parse.Object.extend("List");
  const query = new Parse.Query(List);
  
  const list = await query.get(listId);
  list.set("name", newName);

  await list.save();
}

/**
 * The ACL an application (and its steps) in this list should have:
 * the logged-in owner may read and change it, and everyone the list
 * is shared with may read it. No list (Unsorted) means owner only.
 * Parse does not pass ACLs down from a list, so we copy them ourselves.
 *
 * @param {string|null} listId - Parse ID of the list, or null for Unsorted
 * @returns {Promise<Parse.ACL>}
 */
export async function aclForList(listId) {
  const owner = Parse.User.current();
  const acl = new Parse.ACL(owner);
  if (!listId) return acl;

  const list = await new Parse.Query("List").get(listId);
  for (const [id, permission] of Object.entries(list.getACL().toJSON())) {
    if (id !== owner.id && permission.read) acl.setReadAccess(id, true);
  }
  return acl;
}

/**
 * The ACL of a comment: everyone who may read its application may read
 * the comment. Only the author and the application's owner may change or
 * delete it (the owner needs that to update readers when sharing changes).
 *
 * @param {Parse.ACL} readAcl - ACL whose readers the comment gets
 * @param {string} authorId - Parse ID of the comment's author
 * @param {string} ownerId - Parse ID of the application's owner
 * @returns {Parse.ACL}
 */
export function commentAcl(readAcl, authorId, ownerId) {
  const acl = new Parse.ACL();
  for (const [id, permission] of Object.entries(readAcl.toJSON())) {
    if (permission.read) acl.setReadAccess(id, true);
  }
  acl.setReadAccess(authorId, true);
  acl.setWriteAccess(authorId, true);
  acl.setWriteAccess(ownerId, true);
  return acl;
}

/**
 * Give every application in the list, and every step and comment of those
 * applications, the same readers as the list. Used after sharing and after stopping.
 *
 * @param {Parse.Object} list - The Parse List object
 */
async function syncListAccess(list) {
  const acl = await aclForList(list.id);
  const apps = await new Parse.Query("Application").equalTo("list", list).limit(1000).find();
  const tasks = apps.length
    ? await new Parse.Query("Task").containedIn("application", apps).limit(1000).find()
    : [];
  const comments = apps.length
    ? await new Parse.Query("Comment").containedIn("application", apps).limit(1000).find()
    : [];
  const objects = [...apps, ...tasks];
  objects.forEach((obj) => obj.setACL(new Parse.ACL(acl.toJSON())));
  comments.forEach((comment) =>
    comment.setACL(commentAcl(acl, comment.get("author").id, Parse.User.current().id))
  );
  await Parse.Object.saveAll([...objects, ...comments]);
}

/**
 * Share a list with another user, found by their exact username.
 * Writes the fact twice, as in the course: a ListMember row (the data:
 * who is a member) and read access in the ACLs (the security: what the
 * server will hand them).
 *
 * @param {string} listId - Parse ID of the list to share
 * @param {string} username - Exact username of the friend
 */
export async function shareList(listId, username) {
  const me = Parse.User.current();
  const name = username.trim();

  const friend = await new Parse.Query(Parse.User).equalTo("username", name).first();
  if (!friend) throw new Error(`There is no user called "${name}".`);
  if (friend.id === me.id) throw new Error("You can't share a list with yourself.");

  const list = await new Parse.Query("List").get(listId);
  const existing = await new Parse.Query("ListMember")
    .equalTo("list", list)
    .equalTo("user", friend)
    .first();
  if (existing) throw new Error(`The list is already shared with ${name}.`);

  // The membership row: both owner and friend may change it, so the friend could leave
  const ListMember = Parse.Object.extend("ListMember");
  const member = new ListMember();
  member.set("list", list);
  member.set("user", friend);
  const memberAcl = new Parse.ACL(me);
  memberAcl.setReadAccess(friend, true);
  memberAcl.setWriteAccess(friend, true);
  member.setACL(memberAcl);

  // The friend may read the list, but not change it
  const listAcl = list.getACL();
  listAcl.setReadAccess(friend, true);
  list.setACL(listAcl);

  await Parse.Object.saveAll([member, list]);
  await syncListAccess(list);
}

/**
 * Stop sharing a list with one user: delete the membership row and
 * take their read access away from the list, its applications and steps.
 *
 * @param {string} listId - Parse ID of the list
 * @param {string} userId - Parse ID of the user to remove
 */
export async function stopSharing(listId, userId) {
  const list = await new Parse.Query("List").get(listId);
  const friend = Parse.User.createWithoutData(userId);

  const members = await new Parse.Query("ListMember")
    .equalTo("list", list)
    .equalTo("user", friend)
    .find();
  await Parse.Object.destroyAll(members);

  const listAcl = list.getACL();
  listAcl.setReadAccess(userId, false);
  list.setACL(listAcl);
  await list.save();

  await syncListAccess(list);
}

/**
 * The users a list is shared with.
 *
 * @param {string} listId - Parse ID of the list
 * @returns {Promise<Array<{userId: string, username: string}>>}
 */
export async function getMembers(listId) {
  const list = Parse.Object.extend("List").createWithoutData(listId);
  const rows = await new Parse.Query("ListMember").equalTo("list", list).include("user").find();
  return rows.map((row) => ({
    userId: row.get("user").id,
    username: row.get("user").get("username"),
  }));
}

/**
 * The lists other users have shared with the logged-in user.
 *
 * @returns {Promise<Array<{id: string, name: string, ownerName: string}>>}
 */
export async function getSharedWithMe() {
  const rows = await new Parse.Query("ListMember")
    .equalTo("user", Parse.User.current())
    .include("list")
    .include("list.owner")
    .find();
  return rows
    .map((row) => row.get("list"))
    .filter((list) => list && list.get("name")) // skip lists we can no longer read
    .map((list) => ({
      id: list.id,
      name: list.get("name"),
      ownerName: list.get("owner")?.get("username") ?? "someone",
    }));
}
