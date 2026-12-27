"use strict";

const crypto = require("crypto");

/**
 * Erro padronizado da API para respostas consistentes.
 */
class AppError extends Error {
  constructor(statusCode, code, message, details) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode || 500;
    this.code = code || "INTERNAL_ERROR";
    this.details = details || undefined;
  }
}

/**
 * Injeta `req.requestId` e o cabeçalho `X-Request-Id` em toda requisição.
 */
function attachRequestId(req, res, next) {
  const incoming = req.headers["x-request-id"];
  req.requestId =
    typeof incoming === "string" && incoming.trim().length > 0
      ? incoming.trim().slice(0, 64)
      : crypto.randomUUID();
  res.setHeader("X-Request-Id", req.requestId);
  next();
}

/**
 * Middleware 404 para rotas inexistentes.
 */
function notFoundHandler(req, _res, next) {
  next(
    new AppError(
      404,
      "ROUTE_NOT_FOUND",
      "Rota não encontrada: " + req.method + " " + req.originalUrl
    )
  );
}

/**
 * Envelope padrão de erro JSON (`code`, `message`, `requestId`).
 */
function errorHandler(err, req, res, _next) {
  const status = err && err.statusCode ? err.statusCode : 500;
  const code = err && err.code ? err.code : "INTERNAL_ERROR";
  const message =
    err && err.message ? err.message : "Erro interno inesperado no servidor.";

  const payload = {
    code: code,
    message: message,
    requestId: req.requestId || "unknown"
  };

  if (err && err.details) {
    payload.details = err.details;
  }

  res.status(status).json(payload);
}

module.exports = {
  AppError,
  attachRequestId,
  notFoundHandler,
  errorHandler
};
