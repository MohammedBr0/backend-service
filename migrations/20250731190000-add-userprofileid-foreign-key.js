'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Add foreign key constraint for userprofileId
    await queryInterface.addConstraint('tenants', {
      fields: ['userprofile_id'],
      type: 'foreign key',
      name: 'fk_tenants_userprofile_id',
      references: {
        table: 'users',
        field: 'userprofile_id'
      },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE'
    });

    // Remove the old creatorId column if it exists
    try {
      await queryInterface.removeColumn('tenants', 'creator_id');
    } catch (error) {
      // Column might not exist, ignore error
      console.log('creator_id column does not exist or already removed');
    }
  },

  down: async (queryInterface, Sequelize) => {
    // Remove the foreign key constraint
    await queryInterface.removeConstraint('tenants', 'fk_tenants_userprofile_id');
    
    // Add back the creator_id column if needed
    await queryInterface.addColumn('tenants', 'creator_id', {
      type: Sequelize.UUID,
      allowNull: true
    });
  }
}; 