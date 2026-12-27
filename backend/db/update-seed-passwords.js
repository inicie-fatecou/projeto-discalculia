"use strict";

/**
 * Discalculando — Script idempotente para gerar e aplicar hashes bcrypt reais
 * nas 7 contas de demonstração do ambiente local de desenvolvimento.
 *
 * Uso (a partir de backend/):
 *   node db/update-seed-passwords.js
 *
 * Opcional: defina SEED_DEV_PASSWORD no ambiente para sobrescrever a senha
 * padrão de desenvolvimento documentada em backend/README.md.
 * Recusa execução automática quando NODE_ENV=production.
 */

const bcrypt = require("bcryptjs");
const env = require("../src/config/env");
const { query, getPool } = require("../src/config/db");

const DEMO_LOGINS = [
  "admin",
  "pref.ourinhos",
  "pref.saltogrande",
  "esc.adelaide",
  "prof.anapaula",
  "ra-2024001",
  "ra-2024002"
];

async function main() {
  if (env.nodeEnv === "production") {
    throw new Error(
      "Recusado: update-seed-passwords.js não pode ser executado com NODE_ENV=production."
    );
  }

  const devPassword = process.env.SEED_DEV_PASSWORD || "Discalculando@2026";
  const rounds = env.bcryptRounds || 12;

  let updated = 0;
  for (let i = 0; i < DEMO_LOGINS.length; i++) {
    const login = DEMO_LOGINS[i];
    const hash = await bcrypt.hash(devPassword, rounds);
    const result = await query(
      "UPDATE usuarios SET password_hash = $1 WHERE LOWER(login) = LOWER($2) RETURNING login, perfil, must_change_password",
      [hash, login]
    );
    if (result.rowCount > 0) {
      updated += 1;
      const row = result.rows[0];
      // eslint-disable-next-line no-console
      console.log(
        "OK:",
        row.login,
        "(" + row.perfil + ")",
        "must_change_password=" + row.must_change_password
      );
    } else {
      // eslint-disable-next-line no-console
      console.warn("SKIP (não encontrado no banco):", login);
    }
  }

  // eslint-disable-next-line no-console
  console.log("Total de contas demo atualizadas com hash bcrypt:", updated + "/" + DEMO_LOGINS.length);
}

main()
  .catch(function (err) {
    // eslint-disable-next-line no-console
    console.error("Erro ao atualizar hashes do seed:", err.message);
    process.exitCode = 1;
  })
  .finally(async function () {
    const pool = getPool();
    if (pool) {
      await pool.end();
    }
  });
