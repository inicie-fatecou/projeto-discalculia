"use strict";

const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const env = require("../config/env");
const { query } = require("../config/db");
const { AppError } = require("../middlewares/errorHandler");
const { authenticateJWT } = require("../middlewares/auth");

const router = express.Router();

/**
 * Carrega os IDs de escola vinculados ao usuário (incluindo N:N em professor_escolas — RN03).
 */
async function loadUserEscolaIds(userRow) {
  if (userRow.perfil === "PROFESSOR") {
    const res = await query(
      "SELECT escola_id FROM professor_escolas WHERE professor_id = $1 ORDER BY escola_id ASC",
      [userRow.id]
    );
    const ids = res.rows.map(function (r) {
      return r.escola_id;
    });
    if (ids.length > 0) return ids;
  }
  return userRow.escola_id ? [userRow.escola_id] : [];
}

/**
 * Monta representação pública segura do usuário (sem expor password_hash).
 */
function formatPublicUser(userRow, escolaIds) {
  return {
    id: userRow.id,
    inscricao: userRow.inscricao,
    perfil: userRow.perfil,
    nome: userRow.nome,
    login: userRow.login,
    email: userRow.email || null,
    matricula: userRow.matricula || null,
    prefeituraId: userRow.prefeitura_id || null,
    escolaId: userRow.escola_id || null,
    turmaId: userRow.turma_id || null,
    escolaIds: escolaIds,
    mustChangePassword: Boolean(userRow.must_change_password),
    ultimoLoginEm: userRow.ultimo_login_em || null
  };
}

/**
 * Assina JWT compatível com `middlewares/auth.js`.
 */
function signUserToken(userRow, escolaIds) {
  const payload = {
    sub: userRow.id,
    login: userRow.login,
    perfil: userRow.perfil,
    prefeituraId: userRow.prefeitura_id || null,
    escolaId: userRow.escola_id || null,
    escolaIds: escolaIds,
    mustChangePassword: Boolean(userRow.must_change_password)
  };
  return jwt.sign(payload, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
}

/**
 * POST /api/v1/auth/login
 * Autenticação multiperfil (RF01) — valida login/e-mail/matrícula + bcrypt,
 * carrega vínculos N:N (RN03), atualiza `ultimo_login_em`, emite JWT e
 * sinaliza `mustChangePassword` (RN01) no 1º acesso da Prefeitura.
 */
router.post("/login", async function (req, res, next) {
  try {
    const body = req.body || {};
    const identifier = String(body.identifier || "").trim();
    const password = String(body.password || "");

    if (!identifier || !password) {
      return next(
        new AppError(
          400,
          "AUTH_MISSING_CREDENTIALS",
          "Informe 'identifier' (login, e-mail ou matrícula) e 'password'."
        )
      );
    }

    const found = await query(
      `SELECT id, inscricao, perfil, nome, login, email, matricula, password_hash,
              must_change_password, prefeitura_id, escola_id, turma_id, ativo, ultimo_login_em
       FROM usuarios
       WHERE ativo = TRUE
         AND (
           LOWER(login) = LOWER($1)
           OR (email IS NOT NULL AND LOWER(email) = LOWER($1))
           OR (matricula IS NOT NULL AND LOWER(matricula) = LOWER($1))
         )
       LIMIT 1`,
      [identifier]
    );

    if (found.rowCount === 0) {
      return next(
        new AppError(
          401,
          "AUTH_INVALID_CREDENTIALS",
          "Credenciais inválidas ou conta inativa."
        )
      );
    }

    const userRow = found.rows[0];
    const passwordMatches = await bcrypt.compare(password, userRow.password_hash);
    if (!passwordMatches) {
      return next(
        new AppError(
          401,
          "AUTH_INVALID_CREDENTIALS",
          "Credenciais inválidas ou conta inativa."
        )
      );
    }

    const escolaIds = await loadUserEscolaIds(userRow);

    const updated = await query(
      "UPDATE usuarios SET ultimo_login_em = NOW() WHERE id = $1 RETURNING ultimo_login_em",
      [userRow.id]
    );
    if (updated.rowCount > 0) {
      userRow.ultimo_login_em = updated.rows[0].ultimo_login_em;
    }

    const token = signUserToken(userRow, escolaIds);
    const user = formatPublicUser(userRow, escolaIds);

    return res.status(200).json({
      ok: true,
      token: token,
      user: user,
      mustChangePassword: Boolean(userRow.must_change_password),
      requestId: req.requestId
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/v1/auth/change-password
 * Troca obrigatória de senha no 1º acesso (RN01) ou alteração voluntária (RF03/RF05/RF07).
 * Atualiza `password_hash`, limpa `must_change_password`, grava em `audit_logs`
 * e retorna novo JWT atualizado com `mustChangePassword: false`.
 */
router.post(
  "/change-password",
  authenticateJWT({ allowPendingPasswordChange: true }),
  async function (req, res, next) {
    try {
      const body = req.body || {};
      const currentPassword = String(body.currentPassword || "");
      const newPassword = String(body.newPassword || "");

      if (!currentPassword || !newPassword || newPassword.length < 6) {
        return next(
          new AppError(
            400,
            "PASSWORD_VALIDATION_ERROR",
            "Informe 'currentPassword' e 'newPassword' com no mínimo 6 caracteres."
          )
        );
      }

      if (currentPassword === newPassword) {
        return next(
          new AppError(
            400,
            "PASSWORD_SAME_AS_CURRENT",
            "A nova senha deve ser diferente da senha atual."
          )
        );
      }

      const found = await query(
        `SELECT id, inscricao, perfil, nome, login, email, matricula, password_hash,
                must_change_password, prefeitura_id, escola_id, turma_id, ativo, ultimo_login_em
         FROM usuarios
         WHERE id = $1 AND ativo = TRUE
         LIMIT 1`,
        [req.user.id]
      );

      if (found.rowCount === 0) {
        return next(
          new AppError(404, "USER_NOT_FOUND", "Usuário autenticado não encontrado ou inativo.")
        );
      }

      const userRow = found.rows[0];
      const matches = await bcrypt.compare(currentPassword, userRow.password_hash);
      if (!matches) {
        return next(
          new AppError(
            401,
            "AUTH_INVALID_CURRENT_PASSWORD",
            "A senha atual informada está incorreta."
          )
        );
      }

      const wasPendingRn01 = Boolean(userRow.must_change_password);
      const newHash = await bcrypt.hash(newPassword, env.bcryptRounds || 12);

      await query(
        "UPDATE usuarios SET password_hash = $1, must_change_password = FALSE WHERE id = $2",
        [newHash, userRow.id]
      );
      userRow.must_change_password = false;

      await query(
        `INSERT INTO audit_logs (
           actor_user_id, actor_perfil, action, entity, entity_id, request_id, metadata_json
         ) VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
        [
          userRow.id,
          userRow.perfil,
          "CHANGE_PASSWORD",
          "usuarios",
          userRow.id,
          req.requestId || null,
          JSON.stringify({ resolvedRn01: wasPendingRn01 })
        ]
      );

      const escolaIds = await loadUserEscolaIds(userRow);
      const token = signUserToken(userRow, escolaIds);
      const user = formatPublicUser(userRow, escolaIds);

      return res.status(200).json({
        ok: true,
        token: token,
        user: user,
        mustChangePassword: false,
        requestId: req.requestId
      });
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * POST /api/v1/auth/forgot-password
 * Gera protocolo e token em `password_reset_tokens` (RF01/RF03/RF05/RF07),
 * sem nunca expor senhas reais em texto puro.
 */
router.post("/forgot-password", function (req, _res, next) {
  const body = req.body || {};
  if (!body.identifier || String(body.identifier).trim().length < 3) {
    return next(
      new AppError(
        400,
        "RECOVERY_IDENTIFIER_REQUIRED",
        "Informe login, CNPJ, e-mail ou matrícula para solicitar recuperação."
      )
    );
  }

  return next(
    new AppError(
      501,
      "NOT_IMPLEMENTED_STUB",
      "Stub de POST /api/v1/auth/forgot-password pronto para gravar em 'password_reset_tokens' e mascarar o contato de retorno."
    )
  );
});

/**
 * POST /api/v1/auth/reset-password
 * Valida protocolo/token não expirado em `password_reset_tokens` e redefine a senha.
 */
router.post("/reset-password", function (req, _res, next) {
  const body = req.body || {};
  if (!body.protocol || !body.newPassword || String(body.newPassword).length < 6) {
    return next(
      new AppError(
        400,
        "RESET_PAYLOAD_INVALID",
        "Informe 'protocol' e 'newPassword' (mínimo 6 caracteres)."
      )
    );
  }

  return next(
    new AppError(
      501,
      "NOT_IMPLEMENTED_STUB",
      "Stub de POST /api/v1/auth/reset-password pronto para validar token em 'password_reset_tokens' e registrar em 'audit_logs'."
    )
  );
});

/**
 * GET /api/v1/auth/me
 * Retorna o contexto da sessão autenticada atual.
 */
router.get("/me", authenticateJWT({ allowPendingPasswordChange: true }), function (req, res) {
  res.status(200).json({
    ok: true,
    user: req.user,
    requestId: req.requestId
  });
});

module.exports = router;
