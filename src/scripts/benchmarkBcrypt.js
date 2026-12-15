const bcrypt = require('bcrypt');

async function benchmark() {
  const password = 'PasswordTest123';

  for (const rounds of [10, 12, 14]) {
    console.time(`bcrypt ${rounds} rounds`);

    await bcrypt.hash(password, rounds);

    console.timeEnd(`bcrypt ${rounds} rounds`);
  }
}

benchmark().catch(console.error);