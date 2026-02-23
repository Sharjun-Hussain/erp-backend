const { Permission, Role } = require('../models');

const permissions = [
    // Dashboard & Settings
    { name: 'Dashboard View', group_name: 'Dashboard', description: 'Access to system dashboard' },
    { name: 'Settings View', group_name: 'Settings', description: 'View system settings' },
    { name: 'Settings Edit', group_name: 'Settings', description: 'Modify system settings' },

    // Organization & Branches
    { name: 'Organization View', group_name: 'Organization', description: 'View organization details' },
    { name: 'Organization Edit', group_name: 'Organization', description: 'Edit organization details' },
    { name: 'Branch View', group_name: 'Branch', description: 'View branches' },
    { name: 'Branch Create', group_name: 'Branch', description: 'Create new branch' },
    { name: 'Branch Edit', group_name: 'Branch', description: 'Edit branch details' },
    { name: 'Branch Delete', group_name: 'Branch', description: 'Delete a branch' },

    // User & Role Management
    { name: 'User View', group_name: 'User', description: 'View users' },
    { name: 'User Create', group_name: 'User', description: 'Create new user' },
    { name: 'User Edit', group_name: 'User', description: 'Edit user details' },
    { name: 'User Delete', group_name: 'User', description: 'Delete a user' },
    { name: 'Role View', group_name: 'Role', description: 'View roles' },
    { name: 'Role Create', group_name: 'Role', description: 'Create new role' },
    { name: 'Role Edit', group_name: 'Role', description: 'Edit roles' },
    { name: 'Role Delete', group_name: 'Role', description: 'Delete a role' },

    // Product Catalog
    { name: 'Product View', group_name: 'Product', description: 'View products' },
    { name: 'Product Create', group_name: 'Product', description: 'Create new product' },
    { name: 'Product Edit', group_name: 'Product', description: 'Edit product details' },
    { name: 'Product Delete', group_name: 'Product', description: 'Delete a product' },
    { name: 'Attribute View', group_name: 'Product', description: 'View product attributes' },
    { name: 'Attribute Management', group_name: 'Product', description: 'Manage attributes and values' },
    { name: 'Main Category View', group_name: 'Product', description: 'View main categories' },
    { name: 'Main Category Management', group_name: 'Product', description: 'Manage main categories' },
    { name: 'Sub Category View', group_name: 'Product', description: 'View sub categories' },
    { name: 'Sub Category Management', group_name: 'Product', description: 'Manage sub categories' },
    { name: 'Brand View', group_name: 'Product', description: 'View brands' },
    { name: 'Brand Management', group_name: 'Product', description: 'Manage brands' },
    { name: 'Unit View', group_name: 'Product', description: 'View units' },
    { name: 'Unit Management', group_name: 'Product', description: 'Manage measurement units and containers' },

    // Inventory & Stock
    { name: 'Stock View', group_name: 'Inventory', description: 'View stock levels' },
    { name: 'Stock Adjustment', group_name: 'Inventory', description: 'Perform stock adjustments' },
    { name: 'Stock Transfer', group_name: 'Inventory', description: 'Transfer stock between branches' },

    // Suppliers & Procurement
    { name: 'Supplier View', group_name: 'Supplier', description: 'View suppliers' },
    { name: 'Supplier Create', group_name: 'Supplier', description: 'Add new supplier' },
    { name: 'Supplier Edit', group_name: 'Supplier', description: 'Edit supplier details' },
    { name: 'Supplier Delete', group_name: 'Supplier', description: 'Delete a supplier' },
    { name: 'Supplier Ledger View', group_name: 'Supplier', description: 'View supplier ledger' },
    { name: 'Purchase Order View', group_name: 'Procurement', description: 'View purchase orders' },
    { name: 'Purchase Order Create', group_name: 'Procurement', description: 'Create purchase orders' },
    { name: 'Purchase Order Edit', group_name: 'Procurement', description: 'Edit purchase orders' },
    { name: 'Purchase Order Delete', group_name: 'Procurement', description: 'Delete purchase orders' },
    { name: 'GRN View', group_name: 'Procurement', description: 'View Goods Received Notes' },
    { name: 'GRN Create', group_name: 'Procurement', description: 'Create Goods Received Notes' },
    { name: 'Purchase Return View', group_name: 'Procurement', description: 'View purchase returns' },
    { name: 'Purchase Return Create', group_name: 'Procurement', description: 'Process purchase returns' },

    // Customers & Sales
    { name: 'Customer View', group_name: 'Customer', description: 'View customers' },
    { name: 'Customer Create', group_name: 'Customer', description: 'Add new customer' },
    { name: 'Customer Edit', group_name: 'Customer', description: 'Edit customer details' },
    { name: 'Customer Delete', group_name: 'Customer', description: 'Delete a customer' },
    { name: 'Customer Ledger View', group_name: 'Customer', description: 'View customer ledger' },
    { name: 'POS Access', group_name: 'Sales', description: 'Access to Point of Sale' },
    { name: 'Sale View', group_name: 'Sales', description: 'View sales history' },
    { name: 'Sale Create', group_name: 'Sales', description: 'Create new sales' },
    { name: 'Sale Edit', group_name: 'Sales', description: 'Edit past sales' },
    { name: 'Sale Delete', group_name: 'Sales', description: 'Void or delete sales' },
    { name: 'Sale Return View', group_name: 'Sales', description: 'View sales returns' },
    { name: 'Sale Return Create', group_name: 'Sales', description: 'Process sales returns' },

    // Finance & Accounting
    { name: 'Account View', group_name: 'Finance', description: 'View chart of accounts' },
    { name: 'Account Management', group_name: 'Finance', description: 'Manage accounts' },
    { name: 'Transaction View', group_name: 'Finance', description: 'View journal transactions' },
    { name: 'Transaction Create', group_name: 'Finance', description: 'Record manual transactions' },
    { name: 'Expense View', group_name: 'Finance', description: 'View expenses' },
    { name: 'Expense Management', group_name: 'Finance', description: 'Manage expenses and categories' },
    { name: 'Cheque View', group_name: 'Finance', description: 'View cheques' },
    { name: 'Cheque Management', group_name: 'Finance', description: 'Manage cheques and status' },

    // Reports & Analytics
    { name: 'Report View', group_name: 'Reports', description: 'Access to business reports' },
    { name: 'Inventory Report', group_name: 'Reports', description: 'View detailed inventory reports' },
    { name: 'Sales Report', group_name: 'Reports', description: 'View detailed sales reports' },
    { name: 'Financial Report', group_name: 'Reports', description: 'View financial statements' },
    { name: 'Employee Performance View', group_name: 'Reports', description: 'View employee performance' },

    // Audit Logs
    { name: 'Audit Log View', group_name: 'System', description: 'View system audit logs' }
];

const seedPermissions = async () => {
    console.log('🌱 Seeding Permissions...');
    try {
        for (const p of permissions) {
            await Permission.findOrCreate({
                where: { name: p.name },
                defaults: p
            });
        }

        // Sync Super Admin Role
        const superAdmin = await Role.findOne({ where: { name: 'Super Admin' } });
        if (superAdmin) {
            const allPerms = await Permission.findAll();
            await superAdmin.setPermissions(allPerms);
            console.log('✅ Synchronized Super Admin permissions.');
        }

        console.log('✅ Permissions seeded successfully.');
    } catch (error) {
        console.error('❌ Error seeding permissions:', error);
    }
};

module.exports = seedPermissions;
