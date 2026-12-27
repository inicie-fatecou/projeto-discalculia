"use strict";

const express = require("express");
const { AppError } = require("../middlewares/errorHandler");
const { authenticateJWT, requireRoles, requireScope } = require("../middlewares/auth");

const router = express.Router();

// Todas as rotas de gestão de usuários exigem JWT válido e RN01 concluída
router.use(authenticateJWT());

/**
 * GET /api/v1/users
 * Lista usuários visíveis conforme escopo RBAC (prefeitura_id / escola_id / N:N)
 * ordenados alfabeticamente por nome em pt-BR (RN07).
 */
router.get(
  "/",
  requireRoles("ADMIN", "PREFEITURA", "ESCOLA", "PROFESSOR"),
  requireScope(),
  function (req, _res, next) {
    return next(
      new AppError(
        501,
        "NOT_IMPLEMENTED_STUB",
        "Stub de GET /api/v1/users pronto para consultar 'usuarios' aplicando scopeFilter=" +
          JSON.stringify(req.scopeFilter) +
          " e ORDER BY nome ASC (RN07)."
      )
    );
  }
);

/**
 * GET /api/v1/users/:id
 * Detalha um registro respeitando RBAC e escopo territorial/escolar.
 */
router.get("/:id", requireScope(), function (req, _res, next) {
  return next(
    new AppError(
      501,
      "NOT_IMPLEMENTED_STUB",
      "Stub de GET /api/v1/users/" +
        req.params.id +
        " pronto para buscar em 'usuarios' (e vínculos N:N em 'professor_escolas')."
    )
  );
});

/**
 * POST /api/v1/users
 * Cria novo cadastro respeitando hierarquia RF02–RF09, RN02 (Escola->Prefeitura),
 * RN03 (Professor N:N), RN04 (unicidade) e RN06 (inscrição única).
 */
router.post(
  "/",
  requireRoles("ADMIN", "PREFEITURA", "ESCOLA", "PROFESSOR"),
  requireScope(),
  function (req, _res, next) {
    const body = req.body || {};
    if (!body.perfil || !body.nome || !body.login) {
      return next(
        new AppError(
          400,
          "USER_PAYLOAD_INVALID",
          "Campos obrigatórios ausentes: 'perfil', 'nome' e 'login'."
        )
      );
    }

    return next(
      new AppError(
        501,
        "NOT_IMPLEMENTED_STUB",
        "Stub de POST /api/v1/users pronto para validar RN02–RN06, gerar hash bcrypt e persistir em 'usuarios' + 'audit_logs'."
      )
    );
  }
);

/**
 * PATCH /api/v1/users/:id
 * Atualiza campos editáveis respeitando RN05 (CNPJ/login imutáveis em Prefeitura/Escola;
 * nome/matrícula imutáveis em Professor/Aluno).
 */
router.patch(
  "/:id",
  requireRoles("ADMIN", "PREFEITURA", "ESCOLA", "PROFESSOR"),
  requireScope(),
  function (req, _res, next) {
    return next(
      new AppError(
        501,
        "NOT_IMPLEMENTED_STUB",
        "Stub de PATCH /api/v1/users/" +
          req.params.id +
          " pronto para validar imutabilidade RN05 e atualizar 'usuarios'."
      )
    );
  }
);

/**
 * PATCH /api/v1/users/:id/status
 * Inativa ou reativa cadastro mediante confirmação de senha do ator (RN08).
 */
router.patch(
  "/:id/status",
  requireRoles("ADMIN", "PREFEITURA", "ESCOLA", "PROFESSOR"),
  requireScope(),
  function (req, _res, next) {
    const body = req.body || {};
    if (typeof body.ativo !== "boolean") {
      return next(
        new AppError(400, "STATUS_INVALID", "Informe o campo booleano 'ativo'.")
      );
    }
    if (body.ativo === false && !body.confirmPassword) {
      return next(
        new AppError(
          400,
          "RN08_PASSWORD_REQUIRED",
          "Para inativar um cadastro é obrigatório enviar 'confirmPassword' (RN08)."
        )
      );
    }

    return next(
      new AppError(
        501,
        "NOT_IMPLEMENTED_STUB",
        "Stub de PATCH /api/v1/users/" +
          req.params.id +
          "/status pronto para validar senha RN08, atualizar 'usuarios.ativo' e gravar 'audit_logs'."
      )
    );
  }
);

/**
 * DELETE /api/v1/users/:id
 * Exclusão definitiva mediante confirmação de senha do ator (RN08) e integridade RN02.
 */
router.delete(
  "/:id",
  requireRoles("ADMIN", "PREFEITURA", "ESCOLA", "PROFESSOR"),
  requireScope(),
  function (req, _res, next) {
    const body = req.body || {};
    if (!body.confirmPassword) {
      return next(
        new AppError(
          400,
          "RN08_PASSWORD_REQUIRED",
          "Para excluir um cadastro é obrigatório enviar 'confirmPassword' (RN08)."
        )
      );
    }

    return next(
      new AppError(
        501,
        "NOT_IMPLEMENTED_STUB",
        "Stub de DELETE /api/v1/users/" +
          req.params.id +
          " pronto para validar RN08/RN02, remover registro e auditar em 'audit_logs'."
      )
    );
  }
);

module.exports = router;
