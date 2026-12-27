"use strict";

const express = require("express");
const { query } = require("../config/db");
const { AppError } = require("../middlewares/errorHandler");
const { authenticateJWT, requireRoles, requireScope } = require("../middlewares/auth");

const router = express.Router();

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ACTIVITY_LABELS = {
  1: { slug: "numeros", label: "Conhecendo os Números" },
  2: { slug: "ligar-pontos", label: "Ligar os Pontos" },
  3: { slug: "sequencia", label: "Números em Sequência" },
  4: { slug: "adicao", label: "Adição" },
  5: { slug: "subtracao", label: "Subtração" },
  6: { slug: "multiplicacao", label: "Multiplicação" },
  7: { slug: "divisao", label: "Divisão" }
};

function calcAccuracy(acertos, erros) {
  const total = Number(acertos || 0) + Number(erros || 0);
  if (total <= 0) return 0;
  return Math.round((Number(acertos || 0) / total) * 1000) / 10;
}

/**
 * Monta filtro SQL parametrizado de escopo para consultas com tabela `escolas` (`e`)
 * ou diretamente por coluna `escola_id` / `prefeitura_id`.
 */
function buildSchoolScope(scope, escolaAlias, directEscolaCol) {
  if (scope.level === "GLOBAL") {
    return { empty: false, sql: "TRUE", params: [] };
  }
  if (scope.level === "PREFEITURA") {
    return {
      empty: false,
      sql: escolaAlias + ".prefeitura_id = $1",
      params: [scope.prefeituraId]
    };
  }
  if (scope.level === "ESCOLA") {
    return {
      empty: false,
      sql: directEscolaCol + " = $1",
      params: [scope.escolaId]
    };
  }
  if (scope.level === "PROFESSOR") {
    const ids = Array.isArray(scope.escolaIds) ? scope.escolaIds : [];
    if (ids.length === 0) {
      return { empty: true, sql: "FALSE", params: [] };
    }
    return {
      empty: false,
      sql: directEscolaCol + " = ANY($1::uuid[])",
      params: [ids]
    };
  }
  return { empty: true, sql: "FALSE", params: [] };
}

// Painel restrito a gestores e docentes — perfil ALUNO recebe 403 RBAC_FORBIDDEN
router.use(authenticateJWT());
router.use(requireRoles("ADMIN", "PREFEITURA", "ESCOLA", "PROFESSOR"));
router.use(requireScope());

/**
 * GET /api/v1/dashboard/overview
 * Retorna os KPIs principais agregados de `escolas`, `usuarios`, `turmas` e `game_sessions`
 * estritamente dentro do escopo do usuário autenticado.
 */
router.get("/overview", async function (req, res, next) {
  try {
    const scope = req.scopeFilter;
    const schoolScope = buildSchoolScope(scope, "e", "e.id");
    const turmaScope = buildSchoolScope(scope, "e", "t.escola_id");
    const sessionScope = buildSchoolScope(scope, "e", "gs.escola_id");

    if (schoolScope.empty) {
      return res.status(200).json({
        ok: true,
        scope: scope.level,
        kpis: {
          escolasAtivas: 0,
          turmasAtivas: 0,
          professoresAtivos: 0,
          alunosAtivos: 0,
          totalPartidas: 0,
          totalAcertos: 0,
          totalErros: 0,
          taxaAcertoMedia: 0,
          xpTotal: 0,
          melhorCombo: 0
        },
        requestId: req.requestId
      });
    }

    const escolasRes = await query(
      "SELECT COUNT(*)::int AS total FROM escolas e WHERE e.ativo = TRUE AND " + schoolScope.sql,
      schoolScope.params
    );

    const turmasRes = await query(
      "SELECT COUNT(*)::int AS total " +
        "FROM turmas t " +
        "INNER JOIN escolas e ON e.id = t.escola_id " +
        "WHERE t.ativo = TRUE AND " +
        turmaScope.sql,
      turmaScope.params
    );

    let profCountSql = "SELECT COUNT(DISTINCT u.id)::int AS total FROM usuarios u WHERE u.perfil = 'PROFESSOR' AND u.ativo = TRUE";
    let profParams = [];
    if (scope.level === "PREFEITURA") {
      profCountSql += " AND u.prefeitura_id = $1";
      profParams = [scope.prefeituraId];
    } else if (scope.level === "ESCOLA") {
      profCountSql +=
        " AND (u.escola_id = $1 OR EXISTS (SELECT 1 FROM professor_escolas pe WHERE pe.professor_id = u.id AND pe.escola_id = $1))";
      profParams = [scope.escolaId];
    } else if (scope.level === "PROFESSOR") {
      profCountSql += " AND u.id = $1";
      profParams = [req.user.id];
    }
    const profRes = await query(profCountSql, profParams);

    const alunoScope = buildSchoolScope(scope, "e", "u.escola_id");
    const alunosRes = await query(
      "SELECT COUNT(*)::int AS total " +
        "FROM usuarios u " +
        "LEFT JOIN escolas e ON e.id = u.escola_id " +
        "WHERE u.perfil = 'ALUNO' AND u.ativo = TRUE AND " +
        alunoScope.sql,
      alunoScope.params
    );

    const sessionsRes = await query(
      "SELECT " +
        "  COUNT(*)::int AS total_partidas, " +
        "  COALESCE(SUM(gs.acertos), 0)::int AS total_acertos, " +
        "  COALESCE(SUM(gs.erros), 0)::int AS total_erros, " +
        "  COALESCE(SUM(gs.xp_ganho), 0)::int AS xp_total, " +
        "  COALESCE(MAX(gs.combo_max), 0)::int AS melhor_combo " +
        "FROM game_sessions gs " +
        "LEFT JOIN escolas e ON e.id = gs.escola_id " +
        "WHERE " +
        sessionScope.sql,
      sessionScope.params
    );

    const sRow = sessionsRes.rows[0] || {
      total_partidas: 0,
      total_acertos: 0,
      total_erros: 0,
      xp_total: 0,
      melhor_combo: 0
    };

    return res.status(200).json({
      ok: true,
      scope: scope.level,
      kpis: {
        escolasAtivas: escolasRes.rows[0] ? escolasRes.rows[0].total : 0,
        turmasAtivas: turmasRes.rows[0] ? turmasRes.rows[0].total : 0,
        professoresAtivos: profRes.rows[0] ? profRes.rows[0].total : 0,
        alunosAtivos: alunosRes.rows[0] ? alunosRes.rows[0].total : 0,
        totalPartidas: sRow.total_partidas,
        totalAcertos: sRow.total_acertos,
        totalErros: sRow.total_erros,
        taxaAcertoMedia: calcAccuracy(sRow.total_acertos, sRow.total_erros),
        xpTotal: sRow.xp_total,
        melhorCombo: sRow.melhor_combo
      },
      requestId: req.requestId
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/v1/dashboard/difficulties
 * Agrega acertos/erros por `atividade_id` (1..7) e `atividade_slug` em `game_sessions`,
 * além da distribuição das 11 dificuldades do Quadro 1 (Vieira, 2004) em `usuarios.dificuldades_quadro1`.
 */
router.get("/difficulties", async function (req, res, next) {
  try {
    const scope = req.scopeFilter;
    const sessionScope = buildSchoolScope(scope, "e", "gs.escola_id");
    const alunoScope = buildSchoolScope(scope, "e", "u.escola_id");

    if (sessionScope.empty) {
      return res.status(200).json({
        ok: true,
        scope: scope.level,
        byActivity: [],
        quadro1: [],
        requestId: req.requestId
      });
    }

    const actRes = await query(
      "SELECT " +
        "  gs.atividade_id, " +
        "  gs.atividade_slug, " +
        "  COUNT(*)::int AS partidas, " +
        "  COALESCE(SUM(gs.acertos), 0)::int AS acertos, " +
        "  COALESCE(SUM(gs.erros), 0)::int AS erros, " +
        "  COALESCE(SUM(gs.xp_ganho), 0)::int AS xp_total, " +
        "  COALESCE(ROUND(AVG(gs.duracao_seg))::int, 0) AS duracao_media_seg " +
        "FROM game_sessions gs " +
        "LEFT JOIN escolas e ON e.id = gs.escola_id " +
        "WHERE " +
        sessionScope.sql +
        " GROUP BY gs.atividade_id, gs.atividade_slug " +
        " ORDER BY gs.atividade_id ASC",
      sessionScope.params
    );

    const byActivity = actRes.rows.map(function (r) {
      const meta = ACTIVITY_LABELS[r.atividade_id] || { label: r.atividade_slug };
      return {
        atividadeId: r.atividade_id,
        atividadeSlug: r.atividade_slug,
        titulo: meta.label,
        partidas: r.partidas,
        acertos: r.acertos,
        erros: r.erros,
        acuracia: calcAccuracy(r.acertos, r.erros),
        xpTotal: r.xp_total,
        duracaoMediaSeg: r.duracao_media_seg
      };
    });

    const quadro1Res = await query(
      "SELECT " +
        "  dif AS dificuldade, " +
        "  COUNT(DISTINCT u.id)::int AS total_alunos " +
        "FROM usuarios u " +
        "LEFT JOIN escolas e ON e.id = u.escola_id " +
        "CROSS JOIN LATERAL jsonb_array_elements_text(u.dificuldades_quadro1) AS dif " +
        "WHERE u.perfil = 'ALUNO' AND u.ativo = TRUE AND " +
        alunoScope.sql +
        " GROUP BY dif " +
        " ORDER BY total_alunos DESC, dif ASC",
      alunoScope.params
    );

    const quadro1 = quadro1Res.rows.map(function (r) {
      return {
        dificuldade: r.dificuldade,
        totalAlunos: r.total_alunos
      };
    });

    return res.status(200).json({
      ok: true,
      scope: scope.level,
      byActivity: byActivity,
      quadro1: quadro1,
      requestId: req.requestId
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/v1/dashboard/class-accuracy
 * Retorna a taxa percentual de acerto agrupada por turma (`turmas` + `game_sessions`).
 */
router.get("/class-accuracy", async function (req, res, next) {
  try {
    const scope = req.scopeFilter;
    const turmaScope = buildSchoolScope(scope, "e", "t.escola_id");

    if (turmaScope.empty) {
      return res.status(200).json({
        ok: true,
        scope: scope.level,
        classes: [],
        requestId: req.requestId
      });
    }

    const resClasses = await query(
      "SELECT " +
        "  t.id AS turma_id, " +
        "  t.nome AS turma_nome, " +
        "  t.serie_slug, " +
        "  t.ano_letivo, " +
        "  t.turno, " +
        "  e.id AS escola_id, " +
        "  e.nome AS escola_nome, " +
        "  (SELECT COUNT(*)::int FROM usuarios u WHERE u.turma_id = t.id AND u.perfil = 'ALUNO' AND u.ativo = TRUE) AS alunos_ativos, " +
        "  COUNT(gs.id)::int AS partidas, " +
        "  COALESCE(SUM(gs.acertos), 0)::int AS acertos, " +
        "  COALESCE(SUM(gs.erros), 0)::int AS erros, " +
        "  COALESCE(SUM(gs.xp_ganho), 0)::int AS xp_total " +
        "FROM turmas t " +
        "INNER JOIN escolas e ON e.id = t.escola_id " +
        "LEFT JOIN game_sessions gs ON gs.turma_id = t.id " +
        "WHERE t.ativo = TRUE AND " +
        turmaScope.sql +
        " GROUP BY t.id, t.nome, t.serie_slug, t.ano_letivo, t.turno, e.id, e.nome " +
        " ORDER BY e.nome ASC, t.nome ASC",
      turmaScope.params
    );

    const classes = resClasses.rows.map(function (r) {
      return {
        turmaId: r.turma_id,
        turmaNome: r.turma_nome,
        serieSlug: r.serie_slug,
        anoLetivo: r.ano_letivo,
        turno: r.turno,
        escolaId: r.escola_id,
        escolaNome: r.escola_nome,
        alunosAtivos: r.alunos_ativos,
        partidas: r.partidas,
        acertos: r.acertos,
        erros: r.erros,
        acuracia: calcAccuracy(r.acertos, r.erros),
        xpTotal: r.xp_total
      };
    });

    return res.status(200).json({
      ok: true,
      scope: scope.level,
      classes: classes,
      requestId: req.requestId
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/v1/dashboard/students/:id
 * Visão detalhada do aluno (RA, série, responsável, escola, dificuldades do Quadro 1,
 * KPIs individuais, desempenho por atividade e histórico recente de `game_sessions`).
 */
router.get("/students/:id", async function (req, res, next) {
  try {
    const studentId = req.params.id;
    if (!UUID_REGEX.test(String(studentId || ""))) {
      return next(
        new AppError(400, "INVALID_STUDENT_ID", "Identificador de aluno inválido (UUID esperado).")
      );
    }

    const stuRes = await query(
      `SELECT u.id, u.inscricao, u.nome, u.login, u.email, u.matricula,
              u.prefeitura_id, u.escola_id, u.turma_id, u.professor_responsavel_id,
              u.data_nascimento, u.sexo, u.serie_slug, u.responsavel_nome,
              u.telefone, u.cidade, u.estado, u.dificuldades_quadro1,
              u.observacoes_pedagogicas, u.ativo, u.ultimo_login_em,
              e.nome AS escola_nome,
              t.nome AS turma_nome,
              prof.nome AS professor_nome
       FROM usuarios u
       LEFT JOIN escolas e ON e.id = u.escola_id
       LEFT JOIN turmas t ON t.id = u.turma_id
       LEFT JOIN usuarios prof ON prof.id = u.professor_responsavel_id
       WHERE u.id = $1 AND u.perfil = 'ALUNO'
       LIMIT 1`,
      [studentId]
    );

    if (stuRes.rowCount === 0) {
      return next(new AppError(404, "STUDENT_NOT_FOUND", "Aluno não encontrado."));
    }

    const student = stuRes.rows[0];
    const scope = req.scopeFilter;

    // Validar escopo RBAC
    let allowed = false;
    if (scope.level === "GLOBAL") {
      allowed = true;
    } else if (scope.level === "PREFEITURA") {
      allowed = Boolean(scope.prefeituraId && student.prefeitura_id === scope.prefeituraId);
    } else if (scope.level === "ESCOLA") {
      allowed = Boolean(scope.escolaId && student.escola_id === scope.escolaId);
    } else if (scope.level === "PROFESSOR") {
      const ids = Array.isArray(scope.escolaIds) ? scope.escolaIds : [];
      allowed = Boolean(student.escola_id && ids.indexOf(student.escola_id) !== -1);
    }

    if (!allowed) {
      return next(
        new AppError(
          403,
          "SCOPE_ACCESS_DENIED",
          "Você não possui permissão de escopo para visualizar o progresso deste aluno."
        )
      );
    }

    const sumRes = await query(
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
      [studentId]
    );

    const byActRes = await query(
      `SELECT
         atividade_id,
         atividade_slug,
         COUNT(*)::int AS partidas,
         COALESCE(SUM(acertos), 0)::int AS acertos,
         COALESCE(SUM(erros), 0)::int AS erros,
         COALESCE(SUM(xp_ganho), 0)::int AS xp_total
       FROM game_sessions
       WHERE usuario_id = $1
       GROUP BY atividade_id, atividade_slug
       ORDER BY atividade_id ASC`,
      [studentId]
    );

    const recentRes = await query(
      `SELECT id, atividade_id, atividade_slug, modo_ensino, acertos, erros,
              xp_ganho, combo_max, duracao_seg, payload_json, played_at
       FROM game_sessions
       WHERE usuario_id = $1
       ORDER BY played_at DESC, created_at DESC
       LIMIT 20`,
      [studentId]
    );

    const s = sumRes.rows[0] || {
      partidas: 0,
      acertos: 0,
      erros: 0,
      xp_total: 0,
      melhor_combo: 0,
      duracao_total_seg: 0,
      ultima_partida_em: null
    };

    return res.status(200).json({
      ok: true,
      student: {
        id: student.id,
        inscricao: student.inscricao,
        nome: student.nome,
        login: student.login,
        matricula: student.matricula,
        email: student.email,
        escolaId: student.escola_id,
        escolaNome: student.escola_nome,
        turmaId: student.turma_id,
        turmaNome: student.turma_nome,
        professorNome: student.professor_nome,
        serieSlug: student.serie_slug,
        responsavelNome: student.responsavel_nome,
        telefone: student.telefone,
        dificuldadesQuadro1: Array.isArray(student.dificuldades_quadro1)
          ? student.dificuldades_quadro1
          : [],
        observacoesPedagogicas: student.observacoes_pedagogicas,
        ativo: Boolean(student.ativo),
        ultimoLoginEm: student.ultimo_login_em
      },
      summary: {
        partidas: s.partidas,
        acertos: s.acertos,
        erros: s.erros,
        acuracia: calcAccuracy(s.acertos, s.erros),
        xpTotal: s.xp_total,
        melhorCombo: s.melhor_combo,
        duracaoTotalSeg: s.duracao_total_seg,
        ultimaPartidaEm: s.ultima_partida_em
      },
      byActivity: byActRes.rows.map(function (r) {
        const meta = ACTIVITY_LABELS[r.atividade_id] || { label: r.atividade_slug };
        return {
          atividadeId: r.atividade_id,
          atividadeSlug: r.atividade_slug,
          titulo: meta.label,
          partidas: r.partidas,
          acertos: r.acertos,
          erros: r.erros,
          acuracia: calcAccuracy(r.acertos, r.erros),
          xpTotal: r.xp_total
        };
      }),
      recentSessions: recentRes.rows,
      requestId: req.requestId
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
