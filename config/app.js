const express = require("express");
const app = express();
const cors = require("cors");

app.use(cors());
app.use(express.json());
const { swaggerUi, specs } = require("./swagger");
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(specs));

// Register auth routes
const authRoutes = require("../src/modules/auth/routes");
app.use("/auth", authRoutes);

// Register users routes
const usersRoutes = require("../src/modules/users/routes");
app.use("/auth/user", usersRoutes);

// Register tenants routes
const tenantsRoutes = require("../src/modules/tenants/routes");
app.use("/client/tenant", tenantsRoutes);

// Example health check route
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(`[ERROR] ${req.method} ${req.originalUrl}:`, err.message, err.stack);
  res.status(500).json({ error: err.message });
});

module.exports = app;
