import Parse from "./parse.js";
import { commentAcl } from "./listService.js";

/**
 * Fetch the comments (feedback) on one application, oldest first.
 *
 * @param {string} applicationId - Parse object ID of the application
 * @returns {Promise<Array<Object>>} Comments with author name and date
 */
export async function getComments(applicationId) {
  const query = new Parse.Query("Comment");
  query.equalTo("application", Parse.Object.extend("Application").createWithoutData(applicationId));
  query.include("author");
  query.ascending("createdAt");
  const results = await query.find();
  return results.map((c) => ({
    id: c.id,
    text: c.get("text"),
    createdAt: c.createdAt,
    authorId: c.get("author")?.id,
    authorName: c.get("author")?.get("username") ?? "someone",
  }));
}

/**
 * Add a comment to an application. Owner and members can both comment.
 * The comment gets the same readers as the application.
 *
 * @param {string} applicationId - Parse object ID of the application
 * @param {string} text - The comment
 */
export async function addComment(applicationId, text) {
  const me = Parse.User.current();
  const application = await new Parse.Query("Application").include("list").get(applicationId);
  const ownerId = application.get("list").get("owner").id;   // the owner sits on the list

  const Comment = Parse.Object.extend("Comment");
  const comment = new Comment();
  comment.set("text", text);
  comment.set("author", me);
  comment.set("application", application);
  comment.setACL(commentAcl(application.getACL(), me.id, ownerId));
  await comment.save();
}

/**
 * Delete a comment. The ACL only lets its author (or the application's owner) do this.
 *
 * @param {string} commentId - Parse object ID of the comment
 */
export async function deleteComment(commentId) {
  const comment = await new Parse.Query("Comment").get(commentId);
  await comment.destroy();
}
