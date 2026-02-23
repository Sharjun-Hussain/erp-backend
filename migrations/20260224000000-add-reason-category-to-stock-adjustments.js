'use strict';

module.exports = {
    up: async (queryInterface, Sequelize) => {
        const tableInfo = await queryInterface.describeTable('stock_adjustments');
        if (!tableInfo.reason_category) {
            await queryInterface.addColumn('stock_adjustments', 'reason_category', {
                type: Sequelize.STRING,
                allowNull: true,
                after: 'reason'
            });
        }
    },

    down: async (queryInterface, Sequelize) => {
        const tableInfo = await queryInterface.describeTable('stock_adjustments');
        if (tableInfo.reason_category) {
            await queryInterface.removeColumn('stock_adjustments', 'reason_category');
        }
    }
};
