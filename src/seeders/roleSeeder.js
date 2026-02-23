const { Role, Permission } = require('../models');

const roles = [
    {
        name: 'Manager',
        description: 'Branch manager with most operational access',
        permissions: [
            'Dashboard View', 'Settings View', 'Branch View', 'User View', 'User Create', 'User Edit',
            'Product View', 'Product Create', 'Product Edit', 'Attribute View', 'Attribute Management',
            'Main Category View', 'Main Category Management', 'Sub Category View', 'Sub Category Management',
            'Brand View', 'Brand Management', 'Unit View', 'Unit Management',
            'Stock View', 'Stock Adjustment', 'Stock Transfer',
            'Supplier View', 'Supplier Create', 'Supplier Edit', 'Supplier Ledger View',
            'Purchase Order View', 'Purchase Order Create', 'Purchase Order Edit',
            'GRN View', 'GRN Create', 'Purchase Return View', 'Purchase Return Create',
            'Customer View', 'Customer Create', 'Customer Edit', 'Customer Ledger View',
            'POS Access', 'Sale View', 'Sale Create', 'Sale Return View', 'Sale Return Create',
            'Account View', 'Transaction View', 'Expense View', 'Expense Management',
            'Cheque View', 'Cheque Management',
            'Report View', 'Inventory Report', 'Sales Report', 'Financial Report', 'Employee Performance View'
        ]
    },
    {
        name: 'Cashier',
        description: 'Point of Sale operator',
        permissions: [
            'Dashboard View', 'POS Access', 'Sale Create', 'Sale View', 'Customer View', 'Customer Create',
            'Product View', 'Stock View'
        ]
    },
    {
        name: 'Inventory Manager',
        description: 'Handles stock and procurement',
        permissions: [
            'Dashboard View', 'Product View', 'Product Create', 'Product Edit', 'Attribute View', 'Attribute Management',
            'Main Category View', 'Main Category Management', 'Sub Category View', 'Sub Category Management',
            'Brand View', 'Brand Management', 'Unit View', 'Unit Management',
            'Stock View', 'Stock Adjustment', 'Stock Transfer',
            'Supplier View', 'Supplier Create', 'Supplier Edit', 'Supplier Ledger View',
            'Purchase Order View', 'Purchase Order Create', 'Purchase Order Edit',
            'GRN View', 'GRN Create', 'Purchase Return View', 'Purchase Return Create',
            'Inventory Report'
        ]
    },
    {
        name: 'Accountant',
        description: 'Handles finances and reports',
        permissions: [
            'Dashboard View', 'Account View', 'Account Management', 'Transaction View', 'Transaction Create',
            'Expense View', 'Expense Management', 'Cheque View', 'Cheque Management',
            'Report View', 'Financial Report', 'Sales Report', 'Inventory Report'
        ]
    }
];

const seedRoles = async () => {
    console.log('🌱 Seeding Specialized Roles...');
    try {
        for (const r of roles) {
            const [roleInstance] = await Role.findOrCreate({
                where: { name: r.name },
                defaults: { description: r.description }
            });

            const permissionInstances = await Permission.findAll({
                where: { name: r.permissions }
            });

            await roleInstance.setPermissions(permissionInstances);
            console.log(`✅ Set up ${r.name} with ${permissionInstances.length} permissions.`);
        }
        console.log('✅ Roles seeded successfully.');
    } catch (error) {
        console.error('❌ Error seeding roles:', error);
    }
};

module.exports = seedRoles;
