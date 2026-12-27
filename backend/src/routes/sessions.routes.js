"use strict";

const express = require("express");
const { AppError } = require("../middlewares/errorHandler");
const { authenticateJWT, requireScope } = require("../middlewares/auth");

const router = express.Router();

const ALLOWED_SLUGS = {
  1: "numeros",
  2: "ligar-pontos",
  3: "sequencia",
  4: "adicao",
  5: "subtracao",
  6: "multiplicacao",
  7: "divisao"
};

router.use(authenticateJWT());

/**
 * GET /api/v1/sessions
 * Lista sessões de jogo (`game_sessions`) filtradas automaticamente pelo escopo RBAC:
 * - ALUNO: apenas suas próprias partidas
 * - PROFESSOR: partidas dos alunos das escolas vinculadas (N:N)
 * - ESCOLA: partidas da unidade escolar
 * - PREFEITURA: partidas da rede municipal
 * - ADMIN: visão global
 */
router.get("/", requireScope(), function (req, _res, next) {
  return next(
    new AppError(
      501,
      "NOT_IMPLEMENTED_STUB",
      "Stub de GET /api/v1/sessions pronto para consultar 'game_sessions' com scopeFilter=" +
        JSON.stringify(req.scopeFilter) +
        "."
    )
  );
});

/**
 * POST /api/v1/sessions
 * Registra uma sessão de atividade concluída em TelaJogos (espelho do schema v3).
 */
router.post("/", requireScope(), function (req, _res, next) {
  const body = req.body || {};
  const atividadeId = Number(body.atividade_id);
  const modo = body.modo_ensino || "fund1";

  if (!Number.isInteger(atividadeId) || atividadeId < 1 || atividadeId > 7) {
    return next(
      new AppError(
        400,
        "SESSION_INVALID_ACTIVITY",
        "Campo 'atividade_id' deve ser um inteiro entre 1 e 7."
      )
    );
  }

  if (modo !== "fund1" && modo !== "fund2") {
    return next(
      new AppError(
        400,
        "SESSION_INVALID_MODE",
        "Campo 'modo_ensino' deve ser 'fund1' ou 'fund2'."
      )
    );
  }

  const numericFields = ["acertos", "erros", "xp_ganho", "combo_max", "duracao_seg"];
  for (let i = 0; i < numericFields.length; i++) {
    const key = numericFields[i];
    if (body[key] !== undefined) {
      const val = Number(body[key]);
      if (!Number.isFinite(val) || val < 0) {
        return next(
          new AppError(
            400,
            "SESSION_INVALID_METRIC",
            "Campo '" + key + "' deve ser um número >= 0."
          )
        );
      }
    }
  }

  const expectedSlug = ALLOWED_SLUGS[atividadeId];
  return next(
    new AppError(
      501,
      "NOT_IMPLEMENTED_STUB",
      "Stub de POST /api/v1/sessions validado para atividade " +
        atividadeId +
        " (" +
        expectedSlug +
        ") e pronto para inserir em 'game_sessions'."
    )
  );
});

/**
 * GET /api/v1/sessions/summary/me
 * Resumo consolidado do próprio jogador (XP acumulado, combo máximo, partidas, taxa de acerto).
 */
router.get("/summary/me", function (req, _res, next) {
  return next(
    new AppError(
      501,
      "NOT_IMPLEMENTED_STUB",
      "Stub de GET /api/v1/sessions/summary/me pronto para agregar 'game_sessions' do usuário " +
        req.user.id +
        "."
    )
  );
});

module.exports = router;
