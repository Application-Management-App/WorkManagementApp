import { locateOrCreateCompany } from "./companyContactService.js";
import Parse from "./parse.js";

export async function migrateCompanyNameData() {
  const Application = Parse.Object.extend("Application");
  const query = new Parse.Query(Application);

  query.equalTo("owner", Parse.User.current());
  query.doesNotExist("company");
  query.exists("companyName");

  const oldApps = await query.find();
  if (oldApps.length === 0) return;

  for (const app of oldApps) {
    const oldCompanyName = app.get("companyName")?.trim();

    if (oldCompanyName) {
      const company = await locateOrCreateCompany({companyName: oldCompanyName});
      if (company) app.set("company", company);
    }

    app.unset("companyName");
    await app.save();
  }
}

export async function migrateContactPersonData() {
  const Application = Parse.Object.extend("Application");
  const query = new Parse.Query(Application);

  query.equalTo("owner", Parse.User.current());
  query.include("company");
  query.exists("contactPerson");

  const apps = await query.find();
  if (apps.length === 0) return;

  for (const app of apps) {
    const oldContact = app.get("contactPerson");

    if (!oldContact) continue;

    const company = app.get("company") || null;
    const contactPerson = await locateOrCreateCompany(oldContact, company);

    if (contactPerson) app.set("contactPeople", contactPerson); 

    app.unset("contactPerson");

    await app.save();
  }
}