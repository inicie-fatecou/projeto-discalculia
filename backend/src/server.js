"use strict";

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const env = require("./config/env");
const { checkDatabaseHealth } = require("./config/db");
const {
  AppError,
  attachRequestId,
  notFoundHandler,
  errorHandler
} = require("./middlewares/errorHandler");

const authRoutes = require("./routes/auth.routes");
const usersRoutes = require("./routes/users.routes");
const sessionsRoutes = require("./routes/sessions.routes");
const dashboardRoutes = require("./routes/dashboard.routes");

const app = express();

// ==========================================================================
// Middlewares globais: requestId, segurança HTTP, CORS configurável e JSON
// ==========================================================================
app.use(attachRequestId);
app.use(helmet());
app.use(
  cors({
    origin: function (origin, callback) {
      // Permite requisições sem Origin (curl, healthchecks, testes locais)
      if (!origin || env.corsOrigins === "*") {
        return callback(null, true);
      }
      if (Array.isArray(env.corsOrigins) && env.corsOrigins.indexOf(origin) !== -1) {
        return callback(null, true);
      }
      return callback(
        new AppError(
          403,
          "CORS_ORIGIN_BLOCKED",
          "Origem não autorizada pela política CORS: " + origin
        )
      );
    },
    credentials: true
  })
);
app.use(express.json({ limit: "256kb" }));

// ==========================================================================
// Healthcheck oficial da API
// ==========================================================================
app.get("/api/v1/health", async function (_req, res, next) {
  try {
    const db = await checkDatabaseHealth();
    res.status(200).json({
      ok: true,
      service: "discalculando-api",
      version: "0.1.0",
      schemaVersion: 3,
      environment: env.nodeEnv,
      database: db,
      timestamp: new Date().toISOString(),
      requestId: res.getHeader("X-Request-Id")
    });
  } catch (err) {
    next(err);
  }
});

// ==========================================================================
// Rotas modulares da API REST v1
// ==========================================================================
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/users", usersRoutes);
app.use("/api/v1/sessions", sessionsRoutes);
app.use("/api/v1/dashboard", dashboardRoutes);

// ==========================================================================
// 404 e Envelope Padrão de Erro JSON (`code`, `message`, `requestId`)
// ==========================================================================
app.use(notFoundHandler);
app.use(errorHandler);

if (require.main === module) {
  app.listen(env.port, function () {
    // eslint-disable-next-line no-console
    console.log(
      "[discalculando-api] Servidor escutando em http://localhost:" +
        env.port +
        " (" +
        env.nodeEnv +
        ")"
    );
  });
}

module.exports = app;
