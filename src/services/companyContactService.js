import Parse from "./parse.js";

/**
 * Get a list of every Company this user is using
 * 
 * @returns {Promise<Array<{id: string, companyName: string}>>}
 */
export async function findAllCompanies() {
  const Company = Parse.Object.extend("Company");
  const query = new Parse.Query(Company);

  query.equalTo("owner", Parse.User.current());
  query.ascending("companyName");

  const allCompaies = await query.find();

  return allCompaies.map((c) => ({
    id: c.id,
    companyName: c.get("companyName") || "",
  }));
}

/**
 * Get a list of every ContactPerson this user is using
 * That are used for that Company
 * 
 * @param {string}
 * @returns {Promise<Array<{id: string, contactName: string, contactEmail: string, contactPhoneNumber: string}>>}
 */
export async function findAllContactPeople(companyID) {
  if (!companyID) return [];

  const ContactPerson = Parse.Object.extend("ContactPerson");
  const query = new Parse.Query(ContactPerson);
  
  query.equalTo("owner", Parse.User.current());

  const companyPointer = Parse.Object.extend("Company").createWithoutData(companyID);
  query.equalTo("contactCompany", companyPointer);
  query.ascending("contactName");

  const allContacts = await query.find();

  return allContacts.map((c) => ({
    id: c.id,
    contactName: c.get("contactName") || "",
    contactEmail: c.get("contactEmail") || "",
    contactPhoneNumber: c.get("contactPhoneNumber") || ""
  }));
}

/**
 * Check if the Company is already in the database
 * If not, create a new Company()
 * 
 * @param {Object} companyData 
 * @returns {Promise<Parse.Object|null>}
 */
export async function locateOrCreateCompany(companyData) {
  const name = companyData?.companyName?.trim() || "";

  if (!name) return null;

  const Company = Parse.Object.extend("Company");
  const query = new Parse.Query(Company);

  query.equalTo("owner", Parse.User.current());
  query.equalTo("companyName", name);

  let company = await query.first();
  if (!company) {
    company = new Company();
    company.set("owner", Parse.User.current());
    company.set("companyName", name);
    await company.save();
  }

  return company;
}

/**
 * Check if the contactPerson is already in the database (and that it points towards the company)
 * If not, create a new ContactPerson()
 * 
 * @param {Object} contactData 
 * @param {Parse.Object|null} company 
 * @returns {Promise<Parse.Object|null>}
 */
export async function locateOrCreateContactPerson(contactData, company) {
  const name = contactData?.contactName.trim() || "";
  const email = contactData?.contactEmail.trim() || "";
  const phone = contactData?.contactPhoneNumber.trim() || "";

  if (!name && !email && !phone) return null;

  const ContactPerson = Parse.Object.extend("ContactPerson");
  const query = new Parse.Query(ContactPerson);

  query.equalTo("owner", Parse.User.current());
  query.equalTo("contactCompany", company);    // Match company pointer
  
  query.equalTo("contactName", name);
  query.equalTo("contactEmail", email);
  query.equalTo("contactPhoneNumber", phone);

  let person = await query.first();

  if (!person) {  // If no match, make a new contactPerson
    person = new ContactPerson();

    person.set("owner", Parse.User.current());
    person.set("contactName", name);
    person.set("contactEmail", email);
    person.set("contactPhoneNumber", phone);
    person.set("contactCompany", company);
    await person.save();
  }

  return person;
}

/**
 * Checks if there are still applications pointing towards ContactPerson or Company
 * If none of this user's applications point at the company or the contactPerson, delete them
 * Since Company & ContactPerson entries are per user, if the user no longer uses them, they can be removed
 * 
 * @param {string} fieldName
 * @param {Parse.Object|null} table 
 * @returns {Promise<void>}
 */
export async function deleteIfNoPointer(fieldName, table) {
  if (!table) return;

  const user = Parse.User.current();
  if (!user) return;

  // Fetch applications this user owns through their lists
  const List = Parse.Object.extend("List");
  const listQuery = new Parse.Query(List);
  listQuery.equalTo("owner", user);

  const Application = Parse.Object.extend("Application");
  const query = new Parse.Query(Application);
  query.matchesQuery("list", listQuery); 
  query.equalTo(fieldName, table);

  const remainingPointers = await query.count();

  if (remainingPointers === 0) {
    await table.destroy();
  }
}
