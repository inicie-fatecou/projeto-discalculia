"use strict";

const express = require("express");
const { AppError } = require("../middlewares/errorHandler");
const { authenticateJWT } = require("../middlewares/auth");

const router = express.Router();

/**
 * POST /api/v1/auth/login
 * Autenticação multiperfil (RF01) — valida login/e-mail/matrícula + bcrypt,
 * emite JWT e sinaliza `mustChangePassword` (RN01) no 1º acesso da Prefeitura.
 */
router.post("/login", function (req, _res, next) {
  const body = req.body || {};
  if (!body.identifier || !body.password) {
    return next(
      new AppError(
        400,
        "AUTH_MISSING_CREDENTIALS",
        "Informe 'identifier' (login, e-mail ou matrícula) e 'password'."
      )
    );
  }

  return next(
    new AppError(
      501,
      "NOT_IMPLEMENTED_STUB",
      "Stub de POST /api/v1/auth/login pronto para conectar à tabela 'usuarios' via PostgreSQL (bcryptjs + JWT)."
    )
  );
});

/**
 * POST /api/v1/auth/change-password
 * Troca obrigatória de senha no 1º acesso (RN01) ou alteração voluntária (RF03/RF05/RF07).
 */
router.post(
  "/change-password",
  authenticateJWT({ allowPendingPasswordChange: true }),
  function (req, _res, next) {
    const body = req.body || {};
    if (!body.currentPassword || !body.newPassword || String(body.newPassword).length < 6) {
      return next(
        new AppError(
          400,
          "PASSWORD_VALIDATION_ERROR",
          "Informe 'currentPassword' e 'newPassword' com no mínimo 6 caracteres."
        )
      );
    }

    return next(
      new AppError(
        501,
        "NOT_IMPLEMENTED_STUB",
        "Stub de POST /api/v1/auth/change-password pronto para atualizar 'usuarios.password_hash' e limpar 'must_change_password' (RN01)."
      )
    );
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
