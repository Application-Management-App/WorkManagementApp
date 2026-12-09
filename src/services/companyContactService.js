import Parse from "./parse.js";

/**
 * 
 * @param {Object} companyData 
 * @returns {Promise<Parse.Object|null>}
 */
export async function findOrCreateCompany(companyData) {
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
    //await company.save();
  }

  await company.save();
  return company;
}

/**
 * 
 * @param {Object} contactData 
 * @param {Parse.Object|null} company 
 * @returns {Promise<Parse.Object|null>}
 */
export async function findOrCreateContactPerson(contactData, company) {
  const name = contactData?.contactName.trim() || "";
  const email = contactData?.contactEmail.trim() || "";
  const phone = contactData?.contactPhoneNumber.trim() || "";

  if (!name && !email && !phone) return null;

  const ContactPerson = Parse.Object.extend("ContactPerson");
  const query = new Parse.Query(ContactPerson);

  query.equalTo("owner", Parse.User.current());
  query.equalTo("contactCompany", company);    // Match company pointer
  query.equalTo("contactName", name);

  const people = await query.find(); // Find all contacts with that name

  if (people.length > 1) {
    query.equalTo("contactEmail", email);
    query.equalTo("contactPhoneNumber", phone);
  }

  let person = await query.first(); // Get the contactPerson with this information

  if (!person) {  // If no match, make a new contactPerson
    person = new ContactPerson();

    person.set("owner", Parse.User.current());
    person.set("contactName", name);
    person.set("contactEmail", email);
    person.set("contactPhoneNumber", phone);
    person.set("contactCompany", company);
    //await person.save();
  }

  await person.save();
  return person;
}

/**
 * Checks if there are still applications pointing towards ContactPerson or Company
 * If none of this user's applications point at the company or the contactPerson, delete them
 * 
 * @param {string} fieldName
 * @param {Parse.Object|null} table 
 * @returns {Promise<void>}
 */
export async function deleteIfNoPointer(fieldName, table) {
  if (!table) return;

  const Application = Parse.Object.extend("Application");
  const query = new Parse.Query(Application);
  query.equalTo("owner", Parse.User.current()); // Only check if this user is using that pointer or not
  query.equalTo(fieldName, table);

  const remainingPointers = await query.count();

  if (remainingPointers === 0) {
    //await table.destroy();
  }
}
