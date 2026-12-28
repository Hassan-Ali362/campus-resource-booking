const { execFileSync } = require('node:child_process');
const path = require('node:path');

/** Creates the test database on first use and applies the real migrations. */
module.exports = function globalSetup() {
  require('./env');
  execFileSync(process.execPath, [require.resolve('prisma/build/index.js'), 'migrate', 'deploy'], {
    cwd: path.join(__dirname, '..'),
    env: process.env,
    stdio: 'pipe',
  });
};
