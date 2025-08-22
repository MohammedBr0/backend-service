'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('tenants', {
      id: {
        type: Sequelize.UUID,
        primaryKey: true,
        defaultValue: Sequelize.UUIDV4
      },
      legal_name: {
        type: Sequelize.STRING(100),
        allowNull: false
      },
      company_email: {
        type: Sequelize.STRING(100),
        unique: true,
        allowNull: false
      },
      country_of_registration: {
        type: Sequelize.STRING(100),
        allowNull: false
      },
      registration_date: {
        type: Sequelize.DATEONLY,
        allowNull: false
      },
      registration_number: {
        type: Sequelize.STRING(50),
        allowNull: false
      },
      phone_number: {
        type: Sequelize.STRING(20),
        allowNull: false
      },
      doing_business_as: {
        type: Sequelize.STRING(100)
      },
      status: {
        type: Sequelize.STRING(20),
        defaultValue: 'pending'
      },
      registered_address: {
        type: Sequelize.JSONB,
        allowNull: false
      },
      onboarding_complete: {
        type: Sequelize.BOOLEAN,
        defaultValue: false
      },
      created_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.NOW
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      userprofile_id: {
        type: Sequelize.UUID,
        allowNull: false
      }
    });
  },
  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('tenants');
  }
};
