"use strict";

/**
 * Carregamento centralizado de variáveis de ambiente da Discalculando API.
 * Carrega `dotenv` se estiver instalado, sem falhar em checks estáticos.
 */
try {
  // eslint-disable-next-line global-require
  require("dotenv").config();
} catch (_err) {
  // Em ambientes sem dotenv instalado (ou variáveis injetadas pelo SO), segue normalmente.
}

function parseCorsOrigins(raw) {
  if (!raw || raw === "*") return "*";
  return String(raw)
    .split(",")
    .map(function (origin) {
      return origin.trim();
    })
    .filter(Boolean);
}

const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT) || 3001,
  databaseUrl: process.env.DATABASE_URL || "",
  dbSsl: String(process.env.DB_SSL || "false").toLowerCase() === "true",
  jwtSecret: process.env.JWT_SECRET || "dev_insecure_change_me_in_env",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "8h",
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS) || 12,
  corsOrigins: parseCorsOrigins(
    process.env.CORS_ORIGIN ||
      "http://localhost:5500,http://127.0.0.1:5500,http://localhost:8000,http://127.0.0.1:8000"
  )
};

module.exports = env;
