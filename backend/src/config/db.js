"use strict";

const env = require("./env");

let pool = null;

/**
 * Inicializa o pool PostgreSQL sob demanda (lazy).
 * Permite subir o servidor mesmo antes de provisionar o banco local.
 */
function getPool() {
  if (pool) return pool;
  if (!env.databaseUrl) return null;

  const { Pool } = require("pg");
  pool = new Pool({
    connectionString: env.databaseUrl,
    ssl: env.dbSsl ? { rejectUnauthorized: false } : false,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000
  });

  return pool;
}

/**
 * Executa ping leve no PostgreSQL para o endpoint GET /api/v1/health.
 */
async function checkDatabaseHealth() {
  const activePool = getPool();
  if (!activePool) {
    return {
      configured: false,
      connected: false,
      mode: "stub-no-database-url"
    };
  }

  try {
    await activePool.query("SELECT 1 AS ok");
    return {
      configured: true,
      connected: true,
      mode: "postgresql"
    };
  } catch (err) {
    return {
      configured: true,
      connected: false,
      mode: "postgresql-unreachable",
      detail: env.nodeEnv === "development" ? err.message : undefined
    };
  }
}

async function query(text, params) {
  const activePool = getPool();
  if (!activePool) {
    const err = new Error("DATABASE_URL não configurada no backend/.env.");
    err.code = "DB_NOT_CONFIGURED";
    throw err;
  }
  return activePool.query(text, params);
}

module.exports = {
  getPool,
  checkDatabaseHealth,
  query
};
