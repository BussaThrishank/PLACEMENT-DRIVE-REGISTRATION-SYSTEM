const { validateEnv } = require('../config/env');
const { connectMongoDB, disconnectMongoDB } = require('../config/db');
const { connectSQLite, closeSQLite } = require('../config/sqlite');
const User = require('../models/User');
const { insertAuditEvent } = require('../models/sqliteAuditModel');

const parseArgs = (argv) => {
  const result = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg.startsWith('--')) {
      const key = arg.slice(2);
      const val = argv[i + 1];
      if (val && !val.startsWith('--')) {
        result[key] = val;
        i += 1;
      }
    }
  }
  return result;
};

const main = async () => {
  const args = parseArgs(process.argv.slice(2));
  const { name, email, password } = args;

  if (!name || !email || !password) {
    console.error(
      'Usage: node scripts/createOfficer.js --name "Officer Name" --email "officer@college.edu" --password "StrongPassword123"'
    );
    process.exit(1);
  }

  validateEnv();
  connectSQLite();
  await connectMongoDB();

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new Error(`Account with email ${normalizedEmail} already exists.`);
  }

  const officer = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
    cgpa: null,
    role: 'placement_officer',
  });

  insertAuditEvent({
    actor: officer,
    action: 'OFFICER_PROVISIONED_CLI',
    entityType: 'User',
    entityId: officer._id,
    details: { email: officer.email },
  });

  console.log(`Placement officer provisioned: ${officer.name} (${officer.email})`);
};

main()
  .catch((err) => {
    console.error('Provisioning failed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectMongoDB();
    closeSQLite();
  });
