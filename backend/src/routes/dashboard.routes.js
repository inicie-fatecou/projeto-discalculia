"use strict";

const express = require("express");
const { AppError } = require("../middlewares/errorHandler");
const { authenticateJWT, requireRoles, requireScope } = require("../middlewares/auth");

const router = express.Router();

// Painel restrito a gestores e docentes — perfil ALUNO recebe 403 RBAC_FORBIDDEN
router.use(authenticateJWT());
router.use(requireRoles("ADMIN", "PREFEITURA", "ESCOLA", "PROFESSOR"));
router.use(requireScope());

/**
 * GET /api/v1/dashboard/overview
 * Retorna os 4 KPIs principais (Escolas, Professores, Alunos, Partidas + Taxa média)
 * estritamente dentro do escopo do usuário autenticado.
 */
router.get("/overview", function (req, _res, next) {
  return next(
    new AppError(
      501,
      "NOT_IMPLEMENTED_STUB",
      "Stub de GET /api/v1/dashboard/overview pronto para consolidar KPIs com scopeFilter=" +
        JSON.stringify(req.scopeFilter) +
        "."
    )
  );
});

/**
 * GET /api/v1/dashboard/difficulties
 * Agrega a distribuição das 11 dificuldades do Quadro 1 (Vieira, 2004)
 * a partir de `usuarios.dificuldades_quadro1` no escopo permitido.
 */
router.get("/difficulties", function (req, _res, next) {
  return next(
    new AppError(
      501,
      "NOT_IMPLEMENTED_STUB",
      "Stub de GET /api/v1/dashboard/difficulties pronto para agregar Quadro 1 (jsonb_array_elements_text) em scopeFilter=" +
        JSON.stringify(req.scopeFilter) +
        "."
    )
  );
});

/**
 * GET /api/v1/dashboard/class-accuracy
 * Retorna a taxa percentual de acerto agrupada por turma/série (`turmas` + `game_sessions`).
 */
router.get("/class-accuracy", function (req, _res, next) {
  return next(
    new AppError(
      501,
      "NOT_IMPLEMENTED_STUB",
      "Stub de GET /api/v1/dashboard/class-accuracy pronto para calcular taxa média de acerto por turma."
    )
  );
});

/**
 * GET /api/v1/dashboard/students/:id
 * Visão detalhada do aluno (RA, série, responsável, escola, dificuldades do Quadro 1,
 * KPIs individuais e histórico recente de `game_sessions`).
 */
router.get("/students/:id", function (req, _res, next) {
  return next(
    new AppError(
      501,
      "NOT_IMPLEMENTED_STUB",
      "Stub de GET /api/v1/dashboard/students/" +
        req.params.id +
        " pronto para alimentar o modal de Detalhes Pedagógicos em TelaDashboard."
    )
  );
});

module.exports = router;
