const bcrypt = require('bcryptjs');
const app = require('./app');
const { port } = require('./config/env');
const { sequelize } = require('./models');
const userRepository = require('./repositories/userRepository');

async function seedDummyUser() {
  if (await userRepository.findByUsername('admin')) return;
  await userRepository.create({ username: 'admin', passwordHash: await bcrypt.hash('admin123', 12) });
  console.log('Akun dummy dibuat: admin / admin123');
}

async function start() {
  await sequelize.authenticate();
  await sequelize.sync(); // untuk production, ganti dengan migration
  await seedDummyUser();
  app.listen(port, () => console.log(`Curhat berjalan di http://localhost:${port}`));
}

start().catch((err) => {
  console.error(err);
  process.exit(1);
});
