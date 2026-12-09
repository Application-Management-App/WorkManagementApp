import Parse from "./parse.js";
import { aclForList, commentAcl } from "./listService.js";

/**
 * Fetch the logged-in user's own job applications, newest first.
 * Asking for "owner is me" (and not just "everything I may read") keeps
 * applications that are only shared with me out of my own start screen.
 * Maps Parse objects to plain JS objects for use in React state.
 *
 * @returns {Promise<Array<Object>>} Array of application objects
 */
export async function getApplications() {
  const Application = Parse.Object.extend("Application");
  const query = new Parse.Query(Application);

  query.equalTo("owner", Parse.User.current());
  query.include("list"); // also fetch the list each application points to, for its name
  query.descending("createdAt");

  const results = await query.find();

  return results.map(toPlainApplication);
}

/**
 * Turn a Parse Application object into a plain object for React state.
 *
 * @param {Parse.Object} app
 * @returns {Object}
 */
function toPlainApplication(app) {
  const contact = app.get("contact") || {};

  return {
    id: app.id,
    companyName: app.get("companyName"),
    contact: {
      contactName: contact.contactName || "",
      contactEmail: contact.contactEmail || "",
      contactPhoneNumber: contact.contactPhoneNumber || ""
    },
    jobTitle: app.get("jobTitle"),
    url: app.get("url"),
    postingText: app.get("postingText"),
    deadline: app.get("deadline"),
    status: app.get("status"),
    notes: app.get("notes"),
    followUpDate: app.get("followUpDate"),
    listId: app.get("list")?.id ?? null,
    listName: app.get("list")?.get("name") ?? null,
  };
}

/**
 * Fetch the applications in one list, for example a list someone shared
 * with me. The server only returns the ones my ACL lets me read.
 *
 * @param {string} listId - Parse ID of the list
 * @returns {Promise<Array<Object>>}
 */
export async function getApplicationsInList(listId) {
  const query = new Parse.Query("Application");
  query.equalTo("list", Parse.Object.extend("List").createWithoutData(listId));
  query.include("list");
  query.descending("createdAt");
  const results = await query.find();
  return results.map(toPlainApplication);
}

/**
 * Point an application at a list, or at no list ("Unsorted").
 *
 * @param {Parse.Object} application - The Parse application object
 * @param {string|null} listId - Parse ID of the list, or null for Unsorted
 */
function setList(application, listId) {
  if (listId) {
    application.set("list", Parse.Object.extend("List").createWithoutData(listId));
  } else {
    application.unset("list");
  }
}

/**
 * Create a new application with status "saved".
 * Only companyName is required; other fields default to empty strings.
 *
 * @param {Object} data - Application data from the form
 * @param {string} data.companyName - Company name (required)
 * @param {string} [data.jobTitle] - Job title
 * @param {string} [data.url] - Job posting URL
 * @returns {Promise<Object>} The newly created application object
 */
export async function createApplication(data) {
  const Application = Parse.Object.extend("Application");
  const application = new Application();

  application.set("companyName", data.companyName);
  application.set("jobTitle", data.jobTitle || "");
  application.set("url", data.url || "");
  application.set("notes", data.notes || "");
  application.set("postingText", data.postingText || "");
  if (data.deadline) application.set("deadline", new Date(data.deadline));
  application.set("status", "saved");
  setList(application, data.listId);

  const contact = application.get("contact") || {};
  application.set("contact", {
    contactName: contact.contactName || "",
    contactEmail: contact.contactEmail || "",
    contactPhoneNumber: contact.contactPhoneNumber || ""
  });

  // The logged-in user owns the application and may change it. If it goes
  // into a shared list, the list's members may read it too.
  application.set("owner", Parse.User.current());
  application.setACL(await aclForList(data.listId));

  const result = await application.save();

  return {
    id: result.id,
    companyName: result.get("companyName"),
    contact: result.get("contact"),
    jobTitle: result.get("jobTitle"),
    url: result.get("url"),
    postingText: result.get("postingText"),
    deadline: result.get("deadline"),
    status: result.get("status"),
    notes: result.get("notes"),
    followUpDate: result.get("followUpDate"),
  };
}

/**
 * Update only the status field of an application.
 * Used when changing status via the dropdown in DetailPanel.
 *
 * @param {string} applicationId - Parse object ID
 * @param {string} newStatus - New status value (e.g. "applied", "interview")
 * @returns {Promise<Object>} Object with id and updated status
 */
export async function updateApplicationStatus(applicationId, newStatus) {
  const Application = Parse.Object.extend("Application");
  const query = new Parse.Query(Application);

  const application = await query.get(applicationId);
  application.set("status", newStatus);

  await application.save();

  return {
    id: application.id,
    status: application.get("status"),
  };
}

/**
 * Update multiple fields of an existing application.
 * Uses Parse unset() for clearing the deadline field,
 * since Parse stores undefined (not null) for missing fields.
 *
 * @param {string} applicationId - Parse object ID
 * @param {Object} data - Fields to update
 * @returns {Promise<Object>} The fully updated application object
 */
export async function updateApplication(applicationId, data) {
  const Application = Parse.Object.extend("Application");
  const query = new Parse.Query(Application);
  
  const application = await query.get(applicationId);
  //const contact = application.get("contact") || {};

  if (data.companyName !== undefined) application.set("companyName", data.companyName);
  if (data.contact !== undefined) application.set("contact", data.contact);
  if (data.jobTitle !== undefined) application.set("jobTitle", data.jobTitle);
  if (data.url !== undefined) application.set("url", data.url);
  if (data.notes !== undefined) application.set("notes", data.notes);
  if (data.postingText !== undefined) application.set("postingText", data.postingText);
  if (data.listId !== undefined) {
    setList(application, data.listId);
    // Moving to another list changes who may read it, for its steps too
    const acl = await aclForList(data.listId);
    application.setACL(acl);
    const tasks = await new Parse.Query("Task").equalTo("application", application).find();
    tasks.forEach((task) => task.setACL(new Parse.ACL(acl.toJSON())));
    const comments = await new Parse.Query("Comment").equalTo("application", application).find();
    comments.forEach((comment) =>
      comment.setACL(commentAcl(acl, comment.get("author").id, Parse.User.current().id))
    );
    await Parse.Object.saveAll([...tasks, ...comments]);
  }

  if (data.deadline !== undefined) {
    if (data.deadline) {
      // The form gives "2026-12-15" as text; the database column is a Date
      application.set("deadline", new Date(data.deadline));
    } else {
      application.unset("deadline");
    }
  }

  await application.save();

  return {
    id: application.id,
    companyName: application.get("companyName"),
    contact: application.get("contact"),
    jobTitle: application.get("jobTitle"),
    url: application.get("url"),
    postingText: application.get("postingText"),
    deadline: application.get("deadline"),
    status: application.get("status"),
    notes: application.get("notes"),
    followUpDate: application.get("followUpDate"),
  };
}

/**
 * Delete an application and all its associated tasks.
 * Uses Parse.Object.destroyAll() for batch task deletion,
 * then destroys the application itself.
 *
 * @param {string} applicationId - Parse object ID of the application to delete
 */
export async function deleteApplication(applicationId) {
  const Task = Parse.Object.extend("Task");
  const taskQuery = new Parse.Query(Task);
  const appPointer = Parse.Object.extend("Application").createWithoutData(applicationId);
  taskQuery.equalTo("application", appPointer);
  const tasks = await taskQuery.find();
  await Parse.Object.destroyAll(tasks);

  const comments = await new Parse.Query("Comment").equalTo("application", appPointer).find();
  await Parse.Object.destroyAll(comments);

  const Application = Parse.Object.extend("Application");
  const query = new Parse.Query(Application);
  const application = await query.get(applicationId);
  await application.destroy();
}
