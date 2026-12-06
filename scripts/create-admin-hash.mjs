#!/usr/bin/env node
import bcrypt from 'bcryptjs';
import readline from 'node:readline';

async function main() {
  const argPassword = process.argv[2];
  let password = argPassword;

  if (!password) {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    password = await new Promise((resolve) => {
      rl.question('Enter admin password to hash: ', (answer) => {
        rl.close();
        resolve(answer);
      });
    });
  }

  if (!password || password.trim().length < 8) {
    console.error('Error: Password must be at least 8 characters long.');
    process.exit(1);
  }

  const hash = await bcrypt.hash(password.trim(), 12);
  console.log('\nAdd this to your .env.local:\n');
  console.log(`ADMIN_PASSWORD_HASH="${hash}"\n`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
