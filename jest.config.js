/** `npm test` runs both suites. The api project needs `npm run infra:up`. */
module.exports = {
  projects: ['<rootDir>/apps/web/jest.config.js', '<rootDir>/apps/api/jest.config.js'],
  maxWorkers: 2,
  reporters: ['default'],
  verbose: true,
};
