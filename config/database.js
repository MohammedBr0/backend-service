require("dotenv").config();
const { Sequelize } = require("sequelize");
const logger = require("../src/core/utils/logger");

logger.info(`Connecting to database: ${process.env.DATABASE_URL}`);

const sequelize = new Sequelize(process.env.DATABASE_URL, {
  dialect: "postgres",
  logging: false,
  dialectOptions: {
    ssl: true,
  },
});

// Test DB connection and log result on initialization
sequelize
  .authenticate()
  .then(() => logger.info("[DB] Connection has been established successfully."))
  .catch((err) => {
    logger.error("[DB] Unable to connect to the database:", err.message);
    logger.error("[DB] Error stack:", err.stack);
  });

sequelize
  .sync()
  .then(() =>
    logger.info("[DB] All models synchronized (tables created if missing).")
  )
  .catch((err) => logger.error("[DB] Sync error:", err.message));

module.exports = sequelize;
