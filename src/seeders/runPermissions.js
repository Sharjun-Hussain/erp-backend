require('dotenv').config();
const seedPermissions = require('./permissionSeeder');
const seedRoles = require('./roleSeeder');
const { sequelize } = require('../models');

async function run() {
    try {
        await seedPermissions();
        await seedRoles();
        process.exit(0);
    } catch (error) {
        console.error('Failed to seed permissions:', error);
        process.exit(1);
    }
}

run();
