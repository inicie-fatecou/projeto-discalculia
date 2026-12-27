"use strict";

const env = require("../config/env");
const { AppError } = require("./errorHandler");

const VALID_ROLES = ["ADMIN", "PREFEITURA", "ESCOLA", "PROFESSOR", "ALUNO"];

/**
 * Middleware de validação JWT (esqueleto pronto para produção).
 *
 * Espera `Authorization: Bearer <token>` com payload:
 *   {
 *     sub: "<usuario_uuid>",
 *     login: "prof.anapaula",
 *     perfil: "ADMIN" | "PREFEITURA" | "ESCOLA" | "PROFESSOR" | "ALUNO",
 *     prefeituraId: "<uuid|null>",
 *     escolaId: "<uuid|null>",
 *     escolaIds: ["<uuid>", ...], // RN03 (N:N para PROFESSOR)
 *     mustChangePassword: false   // RN01 (1º acesso PREFEITURA)
 *   }
 */
function authenticateJWT(options) {
  const opts = options || {};
  const allowPendingPasswordChange = Boolean(opts.allowPendingPasswordChange);

  return function jwtMiddleware(req, _res, next) {
    const authHeader = req.headers.authorization || "";
    if (!authHeader.startsWith("Bearer ")) {
      return next(
        new AppError(
          401,
          "AUTH_TOKEN_MISSING",
          "Token de autenticação ausente. Envie Authorization: Bearer <token>."
        )
      );
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return next(
        new AppError(401, "AUTH_TOKEN_EMPTY", "Token Bearer vazio ou inválido.")
      );
    }

    try {
      const jwt = require("jsonwebtoken");
      const decoded = jwt.verify(token, env.jwtSecret);

      if (!decoded || !decoded.sub || VALID_ROLES.indexOf(decoded.perfil) === -1) {
        return next(
          new AppError(401, "AUTH_TOKEN_INVALID_CLAIMS", "Token com claims inválidas.")
        );
      }

      req.user = {
        id: decoded.sub,
        login: decoded.login || "",
        perfil: decoded.perfil,
        prefeituraId: decoded.prefeituraId || null,
        escolaId: decoded.escolaId || null,
        escolaIds: Array.isArray(decoded.escolaIds) ? decoded.escolaIds : [],
        mustChangePassword: Boolean(decoded.mustChangePassword)
      };

      // RN01: bloqueia rotas comuns até a Prefeitura trocar a senha provisória
      if (req.user.mustChangePassword && !allowPendingPasswordChange) {
        return next(
          new AppError(
            403,
            "PASSWORD_CHANGE_REQUIRED",
            "Troca obrigatória de senha pendente no primeiro acesso (RN01). Use POST /api/v1/auth/change-password."
          )
        );
      }

      return next();
    } catch (err) {
      const code =
        err && err.name === "TokenExpiredError"
          ? "AUTH_TOKEN_EXPIRED"
          : "AUTH_TOKEN_INVALID";
      return next(
        new AppError(401, code, "Sessão inválida ou expirada. Faça login novamente.")
      );
    }
  };
}

/**
 * Middleware RBAC por perfil (RF01–RF09).
 * Exemplo: `requireRoles("ADMIN", "PREFEITURA", "ESCOLA", "PROFESSOR")`
 */
function requireRoles() {
  const allowed = Array.prototype.slice.call(arguments);

  return function roleMiddleware(req, _res, next) {
    if (!req.user) {
      return next(
        new AppError(401, "AUTH_REQUIRED", "Autenticação obrigatória para esta rota.")
      );
    }

    if (allowed.indexOf(req.user.perfil) === -1) {
      return next(
        new AppError(
          403,
          "RBAC_FORBIDDEN",
          "Perfil '" +
            req.user.perfil +
            "' não possui permissão para esta operação."
        )
      );
    }

    return next();
  };
}

/**
 * Middleware de escopo territorial/escolar (`prefeitura_id` / `escola_id`).
 *
 * - ADMIN: acesso global sem restrição de escopo.
 * - PREFEITURA: restrito ao seu `prefeitura_id`.
 * - ESCOLA: restrito ao seu `escola_id`.
 * - PROFESSOR: restrito às escolas em `escolaIds` (RN03 — N:N).
 * - ALUNO: restrito ao próprio `usuario_id`.
 *
 * Também anexa `req.scopeFilter` para uso seguro em queries SQL parametrizadas.
 */
function requireScope(options) {
  const opts = options || {};
  const prefeituraParam = opts.prefeituraParam || "prefeituraId";
  const escolaParam = opts.escolaParam || "escolaId";

  return function scopeMiddleware(req, _res, next) {
    if (!req.user) {
      return next(new AppError(401, "AUTH_REQUIRED", "Autenticação obrigatória."));
    }

    const user = req.user;
    const requestedPref =
      (req.params && req.params[prefeituraParam]) ||
      (req.query && req.query[prefeituraParam]) ||
      (req.body && req.body[prefeituraParam]) ||
      null;
    const requestedEsc =
      (req.params && req.params[escolaParam]) ||
      (req.query && req.query[escolaParam]) ||
      (req.body && req.body[escolaParam]) ||
      null;

    if (user.perfil === "ADMIN") {
      req.scopeFilter = { level: "GLOBAL" };
      return next();
    }

    if (user.perfil === "PREFEITURA") {
      if (requestedPref && requestedPref !== user.prefeituraId) {
        return next(
          new AppError(
            403,
            "SCOPE_PREFEITURA_DENIED",
            "Prefeitura só pode acessar registros vinculados ao próprio município."
          )
        );
      }
      req.scopeFilter = { level: "PREFEITURA", prefeituraId: user.prefeituraId };
      return next();
    }

    if (user.perfil === "ESCOLA") {
      if (requestedEsc && requestedEsc !== user.escolaId) {
        return next(
          new AppError(
            403,
            "SCOPE_ESCOLA_DENIED",
            "Escola só pode acessar registros da própria unidade escolar."
          )
        );
      }
      req.scopeFilter = {
        level: "ESCOLA",
        prefeituraId: user.prefeituraId,
        escolaId: user.escolaId
      };
      return next();
    }

    if (user.perfil === "PROFESSOR") {
      const allowedSchools = user.escolaIds.length
        ? user.escolaIds
        : user.escolaId
          ? [user.escolaId]
          : [];
      if (requestedEsc && allowedSchools.indexOf(requestedEsc) === -1) {
        return next(
          new AppError(
            403,
            "SCOPE_PROFESSOR_DENIED",
            "Professor só pode acessar alunos das escolas às quais está vinculado (RN03)."
          )
        );
      }
      req.scopeFilter = {
        level: "PROFESSOR",
        professorId: user.id,
        escolaIds: allowedSchools
      };
      return next();
    }

    // ALUNO
    req.scopeFilter = { level: "SELF", usuarioId: user.id };
    return next();
  };
}

module.exports = {
  VALID_ROLES,
  authenticateJWT,
  requireRoles,
  requireScope
};
