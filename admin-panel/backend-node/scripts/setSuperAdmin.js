// npm run user:super-admin -- <email>
//
// Makes an existing account (it must have signed up first) the one super admin.
// A previous super admin, if any, becomes a normal admin.

import { adminsRepository } from "../src/repositories/admins.repository.js";
import { db } from "../src/providers/database.provider.js";

const email = process.argv[2]?.trim().toLowerCase();

try {
  if (!email) {
    console.error("Usage: npm run user:super-admin -- <email>");
    process.exitCode = 1;
  } else {
    const admin = await adminsRepository.setSuperAdmin(email);
    if (admin) {
      console.log(`${admin.name} <${admin.email}> is now the super admin.`);
    } else {
      console.error(`No account for ${email}. Sign up in the admin panel first, then run this again.`);
      process.exitCode = 1;
    }
  }
} catch (err) {
  console.error(`Failed: ${err.message}`);
  process.exitCode = 1;
} finally {
  await db.close();
}
