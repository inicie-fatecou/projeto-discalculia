"use strict";

const express = require("express");
const { query } = require("../config/db");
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
router.get("/", requireScope(), async function (req, res, next) {
  try {
    const scope = req.scopeFilter;
    const rawLimit = Number(req.query.limit);
    const rawOffset = Number(req.query.offset);
    const limit = Number.isInteger(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 200) : 50;
    const offset = Number.isInteger(rawOffset) && rawOffset >= 0 ? rawOffset : 0;

    const whereClauses = [];
    const params = [];

    if (scope.level === "SELF") {
      params.push(scope.usuarioId);
      whereClauses.push("gs.usuario_id = $" + params.length);
    } else if (scope.level === "PROFESSOR") {
      if (!scope.escolaIds || scope.escolaIds.length === 0) {
        return res.status(200).json({
          ok: true,
          total: 0,
          sessions: [],
          scope: scope.level,
          requestId: req.requestId
        });
      }
      params.push(scope.escolaIds);
      whereClauses.push("gs.escola_id = ANY($" + params.length + "::uuid[])");
    } else if (scope.level === "ESCOLA") {
      params.push(scope.escolaId);
      whereClauses.push("gs.escola_id = $" + params.length);
    } else if (scope.level === "PREFEITURA") {
      params.push(scope.prefeituraId);
      whereClauses.push("e.prefeitura_id = $" + params.length);
    }

    if (req.query.atividade_id !== undefined) {
      const atividadeId = Number(req.query.atividade_id);
      if (!Number.isInteger(atividadeId) || atividadeId < 1 || atividadeId > 7) {
        return next(
          new AppError(
            400,
            "SESSION_INVALID_ACTIVITY",
            "Filtro 'atividade_id' deve ser um inteiro entre 1 e 7."
          )
        );
      }
      params.push(atividadeId);
      whereClauses.push("gs.atividade_id = $" + params.length);
    }

    const whereSql = whereClauses.length ? "WHERE " + whereClauses.join(" AND ") : "";
    const countSql =
      "SELECT COUNT(*)::int AS total " +
      "FROM game_sessions gs " +
      "LEFT JOIN escolas e ON e.id = gs.escola_id " +
      whereSql;

    const countResult = await query(countSql, params);
    const total = countResult.rows[0] ? countResult.rows[0].total : 0;

    const listParams = params.concat([limit, offset]);
    const listSql =
      "SELECT gs.id, gs.usuario_id, u.nome AS usuario_nome, u.login AS usuario_login, " +
      "       gs.escola_id, e.nome AS escola_nome, gs.turma_id, " +
      "       gs.atividade_id, gs.atividade_slug, gs.modo_ensino, " +
      "       gs.acertos, gs.erros, gs.xp_ganho, gs.combo_max, gs.duracao_seg, " +
      "       gs.payload_json, gs.played_at, gs.created_at " +
      "FROM game_sessions gs " +
      "INNER JOIN usuarios u ON u.id = gs.usuario_id " +
      "LEFT JOIN escolas e ON e.id = gs.escola_id " +
      whereSql +
      " ORDER BY gs.played_at DESC, gs.created_at DESC " +
      "LIMIT $" +
      (params.length + 1) +
      " OFFSET $" +
      (params.length + 2);

    const listResult = await query(listSql, listParams);

    return res.status(200).json({
      ok: true,
      total: total,
      sessions: listResult.rows,
      scope: scope.level,
      requestId: req.requestId
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/v1/sessions
 * Registra uma sessão de atividade concluída em TelaJogos (espelho do schema v3).
 */
router.post("/", requireScope(), async function (req, res, next) {
  try {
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

    const metrics = {
      acertos: 0,
      erros: 0,
      xp_ganho: 0,
      combo_max: 0,
      duracao_seg: 0
    };
    const numericFields = Object.keys(metrics);
    for (let i = 0; i < numericFields.length; i++) {
      const key = numericFields[i];
      if (body[key] !== undefined) {
        const val = Number(body[key]);
        if (!Number.isInteger(val) || val < 0) {
          return next(
            new AppError(
              400,
              "SESSION_INVALID_METRIC",
              "Campo '" + key + "' deve ser um inteiro >= 0."
            )
          );
        }
        metrics[key] = val;
      }
    }

    let payloadJson = {};
    if (body.payload_json !== undefined) {
      if (
        !body.payload_json ||
        typeof body.payload_json !== "object" ||
        Array.isArray(body.payload_json)
      ) {
        return next(
          new AppError(
            400,
            "SESSION_INVALID_PAYLOAD_JSON",
            "Campo 'payload_json' deve ser um objeto JSON válido."
          )
        );
      }
      payloadJson = body.payload_json;
    }

    const userContext = await query(
      "SELECT escola_id, turma_id FROM usuarios WHERE id = $1 LIMIT 1",
      [req.user.id]
    );
    const escolaId =
      (userContext.rows[0] && userContext.rows[0].escola_id) || req.user.escolaId || null;
    const turmaId = (userContext.rows[0] && userContext.rows[0].turma_id) || null;

    const expectedSlug = ALLOWED_SLUGS[atividadeId];
    const inserted = await query(
      `INSERT INTO game_sessions (
         usuario_id, escola_id, turma_id, atividade_id, atividade_slug,
         modo_ensino, acertos, erros, xp_ganho, combo_max, duracao_seg, payload_json
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12::jsonb)
       RETURNING id, usuario_id, escola_id, turma_id, atividade_id, atividade_slug,
                 modo_ensino, acertos, erros, xp_ganho, combo_max, duracao_seg,
                 payload_json, played_at, created_at`,
      [
        req.user.id,
        escolaId,
        turmaId,
        atividadeId,
        expectedSlug,
        modo,
        metrics.acertos,
        metrics.erros,
        metrics.xp_ganho,
        metrics.combo_max,
        metrics.duracao_seg,
        JSON.stringify(payloadJson)
      ]
    );

    return res.status(201).json({
      ok: true,
      session: inserted.rows[0],
      requestId: req.requestId
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/v1/sessions/summary/me
 * Resumo consolidado do próprio jogador (partidas, acertos, erros, acurácia, XP acumulado, melhor combo).
 */
router.get("/summary/me", async function (req, res, next) {
  try {
    const result = await query(
      `SELECT
         COUNT(*)::int AS partidas,
         COALESCE(SUM(acertos), 0)::int AS acertos,
         COALESCE(SUM(erros), 0)::int AS erros,
         COALESCE(SUM(xp_ganho), 0)::int AS xp_total,
         COALESCE(MAX(combo_max), 0)::int AS melhor_combo,
         COALESCE(SUM(duracao_seg), 0)::int AS duracao_total_seg,
         MAX(played_at) AS ultima_partida_em
       FROM game_sessions
       WHERE usuario_id = $1`,
      [req.user.id]
    );

    const row = result.rows[0] || {
      partidas: 0,
      acertos: 0,
      erros: 0,
      xp_total: 0,
      melhor_combo: 0,
      duracao_total_seg: 0,
      ultima_partida_em: null
    };

    const totalTentativas = row.acertos + row.erros;
    const acuracia =
      totalTentativas > 0 ? Math.round((row.acertos / totalTentativas) * 1000) / 10 : 0;

    return res.status(200).json({
      ok: true,
      summary: {
        partidas: row.partidas,
        acertos: row.acertos,
        erros: row.erros,
        acuracia: acuracia,
        xpTotal: row.xp_total,
        melhorCombo: row.melhor_combo,
        duracaoTotalSeg: row.duracao_total_seg,
        ultimaPartidaEm: row.ultima_partida_em
      },
      requestId: req.requestId
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
