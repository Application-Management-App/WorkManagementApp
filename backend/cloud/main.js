
// Use Parse.Cloud.define to define as many cloud functions as you want.
// For example:
Parse.Cloud.define("hello", (request) => {
	return "Hello world!";
});

/**
 * Block duplicate sharing: a list can only be shared once with the same
 * person. Runs on the server before a new ListMember row is saved, so it
 * also holds when two tabs share at the same time.
 */
Parse.Cloud.beforeSave("ListMember", async (request) => {
  // Only new memberships are checked
  if (request.original) return;

  const list = request.object.get("list");
  const user = request.object.get("user");
  if (!list || !user) {
    throw new Parse.Error(Parse.Error.INVALID_VALUE, "A membership needs a list and a user.");
  }

  const existing = await new Parse.Query("ListMember")
    .equalTo("list", list)
    .equalTo("user", user)
    .first({ useMasterKey: true });

  if (existing) {
    const friend = await user.fetch({ useMasterKey: true });
    throw new Parse.Error(
      Parse.Error.DUPLICATE_VALUE,
      `The list is already shared with ${friend.get("username")}.`
    );
  }
});
