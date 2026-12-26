/* ==========================================================================
   Discalculando — Painel de Acompanhamento (assets/js/dashboard.js)
   - Respeita RBAC: Admin (rede toda), Prefeitura (sua rede), Escola (unidade),
     Professor (seus alunos), Aluno (redirecionado para TelaJogos/index.html)
   - Cards KPI (Escolas, Professores, Alunos, Partidas jogadas)
   - Gráfico leve HTML/SVG das dificuldades mais recorrentes (Quadro 1 / Vieira 2004)
   - Tabela filtrável e ordenável de alunos com última atividade e taxa de acerto
   - Relatório pronto para impressão (@media print)
   ========================================================================== */

(function (global) {
  "use strict";

  var App = (global.DiscalculandoApp = global.DiscalculandoApp || {});

  var ACTIVITY_LABELS = {
    numeros: "Conhecendo os Números",
    "ligar-pontos": "Ligar os Pontos",
    sequencia: "Números em Sequência",
    adicao: "Adição (+)",
    subtracao: "Subtração (−)",
    multiplicacao: "Multiplicação (×)",
    divisao: "Divisão (÷)"
  };

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatDateTime(iso) {
    if (!iso) return "—";
    try {
      var d = new Date(iso);
      return d.toLocaleString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch (_e) {
      return String(iso).slice(0, 16);
    }
  }

  function computeStudentMetrics(alunos, sessions) {
    return alunos.map(function (aluno) {
      var mine = sessions.filter(function (gs) {
        return (
          gs.alunoId === aluno.id ||
          (aluno.login && String(gs.usuarioLogin || "").toLowerCase() === String(aluno.login).toLowerCase()) ||
          (aluno.matricula && String(gs.usuarioLogin || "").toLowerCase() === String(aluno.matricula).toLowerCase())
        );
      });
      mine.sort(function (a, b) {
        return String(b.timestamp || "").localeCompare(String(a.timestamp || ""));
      });

      var acertos = 0;
      var erros = 0;
      var xp = 0;
      var comboMax = 0;
      mine.forEach(function (g) {
        acertos += Number(g.acertos) || 0;
        erros += Number(g.erros) || 0;
        xp += Number(g.xp) || 0;
        if ((Number(g.comboMax) || 0) > comboMax) comboMax = Number(g.comboMax) || 0;
      });
      var total = acertos + erros;
      var taxa = total > 0 ? Math.round((acertos / total) * 100) : null;
      var last = mine[0] || null;

      var escola = App.storage.getById("escolas", aluno.escolaId);
      var prof = App.storage.getById("professores", aluno.professorId);

      return {
        aluno: aluno,
        escolaNome: escola ? escola.nome : "—",
        profNome: prof ? prof.nome : "—",
        partidas: mine.length,
        acertos: acertos,
        erros: erros,
        xp: xp,
        comboMax: comboMax,
        taxa: taxa,
        ultimaAtividade: last ? (ACTIVITY_LABELS[last.atividade] || last.atividade) : "Sem partidas",
        ultimaData: last ? last.timestamp : "",
        sessions: mine
      };
    });
  }

  function getQuadro1CatalogMap() {
    var map = {};
    var list = (App.storage && App.storage.QUADRO1_DIFICULDADES) || [];
    list.forEach(function (item) {
      map[item.nome] = item.manifestacao || "";
    });
    return map;
  }

  function openStudentDetailModal(metric, session) {
    var modalEl = document.getElementById("modal-student-detail");
    var titleEl = document.getElementById("modal-student-detail-title");
    var subEl = document.getElementById("modal-student-detail-subtitle");
    var bodyEl = document.getElementById("modal-student-detail-body");
    var editLink = document.getElementById("modal-student-edit-link");
    if (!modalEl || !bodyEl || !metric) return;

    var a = metric.aluno;
    var catalogMap = getQuadro1CatalogMap();
    if (titleEl) titleEl.textContent = a.nome;
    if (subEl) {
      subEl.textContent =
        "RA: " +
        (a.matricula || "—") +
        " · Série: " +
        (a.serie || "—") +
        " · " +
        (a.ativo === false ? "Inativo" : "Ativo");
    }

    if (editLink) {
      var canManageAlunos = App.rules.canPerform("alunos", "create", null, session).allowed;
      editLink.classList.toggle("d-none", !canManageAlunos);
    }

    var difs = Array.isArray(a.dificuldades) ? a.dificuldades : [];
    var difHtml = difs.length
      ? difs
          .map(function (nomeDif) {
            var manif = catalogMap[nomeDif] || "Dificuldade registrada no acompanhamento pedagógico.";
            return (
              '<div class="student-dif-item mb-2">' +
              '  <div class="fw-semibold small" style="color: var(--board-bg-deep);">' + escapeHtml(nomeDif) + "</div>" +
              '  <div class="small text-muted">' + escapeHtml(manif) + "</div>" +
              "</div>"
            );
          })
          .join("")
      : '<p class="small text-muted mb-0">Nenhuma dificuldade do Quadro 1 registrada para este aluno.</p>';

    var obsHtml = a.observacoesDificuldade
      ? '<div class="alert alert-light border small mt-2 mb-0"><strong>Observações pedagógicas:</strong> ' +
        escapeHtml(a.observacoesDificuldade) +
        "</div>"
      : "";

    var sessHtml =
      metric.sessions && metric.sessions.length
        ? '<div class="table-responsive"><table class="table table-sm align-middle crud-table mb-0">' +
          "<thead><tr><th>Atividade</th><th>Nível</th><th>Acertos / Erros</th><th>XP</th><th>Combo Máx.</th><th>Data</th></tr></thead><tbody>" +
          metric.sessions
            .slice(0, 10)
            .map(function (gs) {
              var nivelLabel = gs.nivel === "fund2" ? "Fund. II" : "Fund. I";
              return (
                "<tr>" +
                '<td class="fw-semibold">' + escapeHtml(ACTIVITY_LABELS[gs.atividade] || gs.atividade) + "</td>" +
                '<td><span class="badge text-bg-light border text-dark">' + nivelLabel + "</span></td>" +
                "<td>" + (Number(gs.acertos) || 0) + " / " + (Number(gs.erros) || 0) + "</td>" +
                "<td><strong>" + (Number(gs.xp) || 0) + " XP</strong></td>" +
                "<td>×" + (Number(gs.comboMax) || 0) + "</td>" +
                '<td class="small text-muted">' + escapeHtml(formatDateTime(gs.timestamp)) + "</td>" +
                "</tr>"
              );
            })
            .join("") +
          "</tbody></table></div>"
        : '<p class="small text-muted mb-0">Este aluno ainda não possui partidas registradas em gameSessions.</p>';

    var contatoResp = [a.responsavel || "—", a.telefone || "", a.emailResponsavel || ""]
      .filter(Boolean)
      .join(" · ");

    bodyEl.innerHTML =
      '<div class="row g-2 mb-3 small">' +
      '  <div class="col-md-6"><div class="p-2 rounded border bg-light"><strong>Escola / Unidade:</strong> ' + escapeHtml(metric.escolaNome) + "</div></div>" +
      '  <div class="col-md-6"><div class="p-2 rounded border bg-light"><strong>Professor:</strong> ' + escapeHtml(metric.profNome) + "</div></div>" +
      '  <div class="col-12"><div class="p-2 rounded border bg-light"><strong>Responsável:</strong> ' + escapeHtml(contatoResp) + "</div></div>" +
      "</div>" +
      '<div class="row g-2 mb-3">' +
      '  <div class="col-6 col-md-3"><div class="kpi-mini-card"><div class="kpi-label">Partidas</div><div class="h5 fw-bold mb-0">' + metric.partidas + "</div></div></div>" +
      '  <div class="col-6 col-md-3"><div class="kpi-mini-card kpi-mini-card--highlight"><div class="kpi-label">XP Total</div><div class="h5 fw-bold mb-0">' + metric.xp + "</div></div></div>" +
      '  <div class="col-6 col-md-3"><div class="kpi-mini-card"><div class="kpi-label">Combo Máx.</div><div class="h5 fw-bold mb-0">×' + metric.comboMax + "</div></div></div>" +
      '  <div class="col-6 col-md-3"><div class="kpi-mini-card"><div class="kpi-label">Taxa de Acerto</div><div class="h5 fw-bold mb-0">' + (metric.taxa === null ? "—" : metric.taxa + "%") + '</div><div class="small text-muted">' + metric.acertos + " / " + (metric.acertos + metric.erros) + "</div></div></div>" +
      "</div>" +
      '<div class="mb-3">' +
      '  <h3 class="h6 fw-bold mb-2" style="color: var(--board-bg-deep);">Dificuldades do Quadro 1 (Vieira, 2004)</h3>' +
      difHtml +
      obsHtml +
      "</div>" +
      '<div>' +
      '  <h3 class="h6 fw-bold mb-2" style="color: var(--board-bg-deep);">Histórico Recente de Sessões (gameSessions)</h3>' +
      sessHtml +
      "</div>";

    if (global.bootstrap && global.bootstrap.Modal) {
      global.bootstrap.Modal.getOrCreateInstance(modalEl).show();
    }
  }

  var quadro1ChartInstance = null;
  var turmaChartInstance = null;

  var SERIE_LABELS = {
    "1-ano": "1º Ano",
    "2-ano": "2º Ano",
    "3-ano": "3º Ano",
    "4-ano": "4º Ano",
    "5-ano": "5º Ano",
    "6-ano": "6º Ano",
    "7-ano": "7º Ano",
    "8-ano": "8º Ano",
    "9-ano": "9º Ano"
  };

  function formatSerieLabel(raw) {
    var key = String(raw || "").trim().toLowerCase();
    if (!key) return "Sem turma";
    return SERIE_LABELS[key] || String(raw).trim();
  }

  function computeClassAccuracy(metrics) {
    var groups = {};
    (metrics || []).forEach(function (m) {
      var label = formatSerieLabel(m.aluno && m.aluno.serie);
      if (!groups[label]) {
        groups[label] = {
          turma: label,
          alunos: 0,
          partidas: 0,
          acertos: 0,
          erros: 0
        };
      }
      groups[label].alunos += 1;
      groups[label].partidas += Number(m.partidas) || 0;
      groups[label].acertos += Number(m.acertos) || 0;
      groups[label].erros += Number(m.erros) || 0;
    });

    return Object.keys(groups)
      .sort(function (a, b) {
        return a.localeCompare(b, "pt-BR", { numeric: true });
      })
      .map(function (key) {
        var g = groups[key];
        var total = g.acertos + g.erros;
        g.taxa = total > 0 ? Math.round((g.acertos / total) * 100) : 0;
        g.hasData = total > 0;
        return g;
      });
  }

  function renderDifficultyChart(alunos) {
    var container = document.getElementById("dash-quadro1-chart");
    var canvasWrap = document.getElementById("dash-quadro1-canvas-wrap");
    var canvas = document.getElementById("dash-quadro1-canvas");
    if (!container) return;

    if (quadro1ChartInstance) {
      quadro1ChartInstance.destroy();
      quadro1ChartInstance = null;
    }

    var counts = {};
    var totalAlunos = alunos.length;
    alunos.forEach(function (a) {
      (a.dificuldades || []).forEach(function (d) {
        counts[d] = (counts[d] || 0) + 1;
      });
    });

    var entries = Object.keys(counts)
      .map(function (name) {
        return { name: name, count: counts[name] };
      })
      .sort(function (a, b) {
        if (b.count !== a.count) return b.count - a.count;
        return a.name.localeCompare(b.name, "pt-BR");
      });

    if (entries.length === 0) {
      if (canvasWrap) canvasWrap.classList.add("d-none");
      container.classList.remove("d-none");
      container.innerHTML = '<p class="small text-muted mb-0">Nenhuma dificuldade do Quadro 1 registrada nos alunos deste escopo.</p>';
      return;
    }

    // Tenta renderizar via Chart.js; cai automaticamente para SVG/HTML se offline
    if (typeof global.Chart === "function" && canvas && canvasWrap) {
      try {
        canvasWrap.classList.remove("d-none");
        container.classList.add("d-none");
        container.innerHTML = "";
        var shortLabels = entries.map(function (e) {
          return e.name.length > 36 ? e.name.slice(0, 34) + "…" : e.name;
        });
        quadro1ChartInstance = new global.Chart(canvas.getContext("2d"), {
          type: "bar",
          data: {
            labels: shortLabels,
            datasets: [
              {
                label: "Alunos",
                data: entries.map(function (e) { return e.count; }),
                backgroundColor: "#175935",
                hoverBackgroundColor: "#237a4b",
                borderRadius: 6,
                maxBarThickness: 24
              }
            ]
          },
          options: {
            indexAxis: "y",
            responsive: true,
            maintainAspectRatio: false,
            animation: { duration: 250 },
            plugins: {
              legend: { display: false },
              tooltip: {
                callbacks: {
                  title: function (items) {
                    var idx = items[0] ? items[0].dataIndex : 0;
                    return entries[idx] ? entries[idx].name : "";
                  },
                  label: function (ctx) {
                    var count = ctx.parsed.x || 0;
                    var pct = totalAlunos > 0 ? Math.round((count / totalAlunos) * 100) : 0;
                    return count + " aluno(s) (" + pct + "% do escopo)";
                  }
                }
              }
            },
            scales: {
              x: {
                beginAtZero: true,
                ticks: { precision: 0, stepSize: 1 },
                grid: { color: "rgba(23, 89, 53, 0.08)" }
              },
              y: {
                grid: { display: false },
                ticks: { font: { size: 11 } }
              }
            }
          }
        });
        return;
      } catch (_err) {
        if (canvasWrap) canvasWrap.classList.add("d-none");
        container.classList.remove("d-none");
      }
    }

    // Fallback SVG/HTML (modo offline)
    if (canvasWrap) canvasWrap.classList.add("d-none");
    container.classList.remove("d-none");
    var maxCount = entries[0].count || 1;
    var rowsHtml = entries
      .map(function (item) {
        var pctOfMax = Math.max(8, Math.round((item.count / maxCount) * 100));
        var pctAlunos = totalAlunos > 0 ? Math.round((item.count / totalAlunos) * 100) : 0;
        return (
          '<div class="chart-bar-row mb-2">' +
          '  <div class="d-flex justify-content-between align-items-baseline gap-2 small mb-1">' +
          '    <span class="fw-semibold text-truncate" title="' + escapeHtml(item.name) + '">' + escapeHtml(item.name) + "</span>" +
          '    <span class="text-muted text-nowrap">' + item.count + " aluno(s) (" + pctAlunos + "%)</span>" +
          "  </div>" +
          '  <svg class="chart-bar-svg" viewBox="0 0 100 8" preserveAspectRatio="none" role="img" aria-label="' + escapeHtml(item.name) + ": " + item.count + ' aluno(s)">' +
          '    <rect x="0" y="0" width="100" height="8" rx="4" fill="#e4ece7"></rect>' +
          '    <rect x="0" y="0" width="' + pctOfMax + '" height="8" rx="4" fill="#175935"></rect>' +
          "  </svg>" +
          "</div>"
        );
      })
      .join("");

    container.innerHTML = rowsHtml;
  }

  function renderClassAccuracyChart(metrics) {
    var container = document.getElementById("dash-turma-chart");
    var canvasWrap = document.getElementById("dash-turma-canvas-wrap");
    var canvas = document.getElementById("dash-turma-canvas");
    if (!container) return;

    if (turmaChartInstance) {
      turmaChartInstance.destroy();
      turmaChartInstance = null;
    }

    var turmas = computeClassAccuracy(metrics);
    if (turmas.length === 0) {
      if (canvasWrap) canvasWrap.classList.add("d-none");
      container.classList.remove("d-none");
      container.innerHTML = '<p class="small text-muted mb-0">Nenhum aluno cadastrado neste escopo para agrupar por turma.</p>';
      return;
    }

    var colors = turmas.map(function (t) {
      if (!t.hasData) return "#94a3b8";
      if (t.taxa >= 75) return "#175935";
      if (t.taxa >= 50) return "#d96b27";
      return "#b91c1c";
    });

    // Chart.js (online) com fallback automático para SVG/HTML (offline)
    if (typeof global.Chart === "function" && canvas && canvasWrap) {
      try {
        canvasWrap.classList.remove("d-none");
        container.classList.add("d-none");
        container.innerHTML = "";
        turmaChartInstance = new global.Chart(canvas.getContext("2d"), {
          type: "bar",
          data: {
            labels: turmas.map(function (t) { return t.turma; }),
            datasets: [
              {
                label: "Taxa de Acerto (%)",
                data: turmas.map(function (t) { return t.taxa; }),
                backgroundColor: colors,
                borderRadius: 6,
                maxBarThickness: 44
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: { duration: 250 },
            plugins: {
              legend: { display: false },
              tooltip: {
                callbacks: {
                  label: function (ctx) {
                    var t = turmas[ctx.dataIndex];
                    if (!t || !t.hasData) return "Sem partidas registradas (" + (t ? t.alunos : 0) + " aluno(s))";
                    return t.taxa + "% de acerto (" + t.acertos + "/" + (t.acertos + t.erros) + " · " + t.partidas + " partida(s))";
                  }
                }
              }
            },
            scales: {
              y: {
                beginAtZero: true,
                max: 100,
                ticks: {
                  callback: function (v) { return v + "%"; }
                },
                grid: { color: "rgba(23, 89, 53, 0.08)" }
              },
              x: {
                grid: { display: false }
              }
            }
          }
        });
        return;
      } catch (_err) {
        if (canvasWrap) canvasWrap.classList.add("d-none");
        container.classList.remove("d-none");
      }
    }

    // Fallback SVG/HTML (modo offline)
    if (canvasWrap) canvasWrap.classList.add("d-none");
    container.classList.remove("d-none");
    container.innerHTML = turmas
      .map(function (t, idx) {
        var fill = colors[idx];
        var width = t.hasData ? Math.max(8, t.taxa) : 4;
        var labelRight = t.hasData ? t.taxa + "% (" + t.partidas + " partida(s))" : "Sem partidas";
        return (
          '<div class="chart-bar-row mb-2">' +
          '  <div class="d-flex justify-content-between align-items-baseline gap-2 small mb-1">' +
          '    <span class="fw-semibold">' + escapeHtml(t.turma) + ' <span class="text-muted fw-normal">(' + t.alunos + " aluno(s))</span></span>" +
          '    <span class="text-muted text-nowrap">' + escapeHtml(labelRight) + "</span>" +
          "  </div>" +
          '  <svg class="chart-bar-svg" viewBox="0 0 100 8" preserveAspectRatio="none" role="img" aria-label="' + escapeHtml(t.turma) + ": " + escapeHtml(labelRight) + '">' +
          '    <rect x="0" y="0" width="100" height="8" rx="4" fill="#e4ece7"></rect>' +
          '    <rect x="0" y="0" width="' + width + '" height="8" rx="4" fill="' + fill + '"></rect>' +
          "  </svg>" +
          "</div>"
        );
      })
      .join("");
  }

  function initDashboardPage() {
    if (!document.getElementById("dashboard-content")) return;

    var guardBox = document.getElementById("dashboard-guard");
    var mainContent = document.getElementById("dashboard-content");
    var session = App.storage.getSession();
    var perm = App.rules.canPerform("dashboard", "view", null, session);

    if (!perm.allowed) {
      mainContent.classList.add("d-none");
      guardBox.classList.remove("d-none");

      if (perm.redirectToGames) {
        guardBox.innerHTML =
          '<div class="alert alert-info mb-0">' +
          '  <h2 class="h5 fw-bold mb-1">Redirecionando para a área de Jogos...</h2>' +
          '  <p class="mb-3">' + escapeHtml(perm.reason) + "</p>" +
          '  <a href="../TelaJogos/index.html" class="btn btn-brand">Ir para Jogos Agora</a>' +
          "</div>";
        setTimeout(function () {
          global.location.href = "../TelaJogos/index.html";
        }, 900);
      } else {
        guardBox.innerHTML =
          '<div class="alert alert-warning mb-0 d-flex flex-wrap align-items-center justify-content-between gap-3">' +
          '  <div>' +
          '    <h2 class="h5 fw-bold mb-1">Autenticação necessária (RF01)</h2>' +
          '    <p class="mb-0 small">Faça login como Administrador, Prefeitura, Escola ou Professor para visualizar o Painel de Acompanhamento.</p>' +
          "  </div>" +
          '  <a href="../TelaLogin/main.html" class="btn btn-brand">Ir para Login</a>' +
          "</div>";
      }
      return;
    }

    // Perfil autorizado
    guardBox.classList.add("d-none");
    mainContent.classList.remove("d-none");

    var scopeLabel = document.getElementById("dash-scope-label");
    var printMeta = document.getElementById("dash-print-meta");
    var scopeMap = {
      administrador: "Visão global da rede cadastrada",
      prefeitura: "Rede municipal vinculada a " + session.nome,
      escola: "Unidade escolar: " + session.nome,
      professor: "Turmas e alunos acompanhados por " + session.nome
    };
    if (scopeLabel) scopeLabel.textContent = scopeMap[session.perfil] || session.nome;
    if (printMeta) {
      printMeta.textContent =
        "Emitido por: " + session.nome + " (" + session.perfil + ") · Data: " + formatDateTime(new Date().toISOString());
    }

    var escolas = App.rules.listVisible("escolas", { includeInactive: false });
    var professores = App.rules.listVisible("professores", { includeInactive: false });
    var alunos = App.rules.listVisible("alunos", { includeInactive: true });
    var sessions = App.rules.listVisibleGameSessions();

    // Para Professor, contar escolas em que atua
    var escolasCount = escolas.length;
    var profsCount = professores.length;
    if (session.perfil === "professor") {
      var profRec = App.storage.getById("professores", session.id);
      escolasCount = profRec && Array.isArray(profRec.escolaIds) ? profRec.escolaIds.length : 0;
      profsCount = 1;
    }

    document.getElementById("kpi-escolas").textContent = String(escolasCount);
    document.getElementById("kpi-professores").textContent = String(profsCount);
    document.getElementById("kpi-alunos").textContent = String(alunos.length);
    document.getElementById("kpi-partidas").textContent = String(sessions.length);

    var totalHits = 0;
    var totalMisses = 0;
    sessions.forEach(function (g) {
      totalHits += Number(g.acertos) || 0;
      totalMisses += Number(g.erros) || 0;
    });
    var avgTaxa = totalHits + totalMisses > 0 ? Math.round((totalHits / (totalHits + totalMisses)) * 100) : 0;
    var avgEl = document.getElementById("kpi-taxa-media");
    if (avgEl) avgEl.textContent = totalHits + totalMisses > 0 ? "Taxa média: " + avgTaxa + "%" : "Sem partidas ainda";

    // Gráficos (Quadro 1 + Taxa de Acerto por Turma)
    var metrics = computeStudentMetrics(alunos, sessions);
    renderDifficultyChart(alunos);
    renderClassAccuracyChart(metrics);

    // Filtros e tabela de alunos
    var searchInput = document.getElementById("dash-filter-search");
    var schoolSelect = document.getElementById("dash-filter-escola");
    var sortSelect = document.getElementById("dash-sort-by");
    var tbody = document.getElementById("dash-tbody-alunos");

    // Popular filtro de escolas presentes nos alunos visíveis
    var schoolMap = {};
    metrics.forEach(function (m) {
      if (m.aluno.escolaId && !schoolMap[m.aluno.escolaId]) {
        schoolMap[m.aluno.escolaId] = m.escolaNome;
      }
    });
    if (schoolSelect) {
      var opts = '<option value="">Todas as escolas</option>';
      Object.keys(schoolMap)
        .sort(function (a, b) {
          return schoolMap[a].localeCompare(schoolMap[b], "pt-BR");
        })
        .forEach(function (id) {
          opts += '<option value="' + escapeHtml(id) + '">' + escapeHtml(schoolMap[id]) + "</option>";
        });
      schoolSelect.innerHTML = opts;
    }

    function renderTable() {
      var q = String(searchInput ? searchInput.value : "").trim().toLowerCase();
      var escFilter = schoolSelect ? schoolSelect.value : "";
      var sortBy = sortSelect ? sortSelect.value : "nome-asc";

      var list = metrics.filter(function (m) {
        if (escFilter && m.aluno.escolaId !== escFilter) return false;
        if (q) {
          var hay = (m.aluno.nome + " " + m.aluno.matricula + " " + m.escolaNome).toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      });

      list.sort(function (a, b) {
        if (sortBy === "taxa-desc") {
          return (b.taxa === null ? -1 : b.taxa) - (a.taxa === null ? -1 : a.taxa);
        }
        if (sortBy === "taxa-asc") {
          return (a.taxa === null ? 999 : a.taxa) - (b.taxa === null ? 999 : b.taxa);
        }
        if (sortBy === "recente") {
          return String(b.ultimaData || "").localeCompare(String(a.ultimaData || ""));
        }
        return a.aluno.nome.localeCompare(b.aluno.nome, "pt-BR", { sensitivity: "base" });
      });

      if (list.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-3">Nenhum aluno corresponde aos filtros selecionados.</td></tr>';
        return;
      }

      tbody.innerHTML = list
        .map(function (m) {
          var taxaBadge;
          if (m.taxa === null) {
            taxaBadge = '<span class="badge text-bg-secondary">Sem jogos</span>';
          } else if (m.taxa >= 75) {
            taxaBadge = '<span class="badge text-bg-success">' + m.taxa + "%</span>";
          } else if (m.taxa >= 50) {
            taxaBadge = '<span class="badge text-bg-warning text-dark">' + m.taxa + "%</span>";
          } else {
            taxaBadge = '<span class="badge text-bg-danger">' + m.taxa + "%</span>";
          }

          var difText = (m.aluno.dificuldades || []).slice(0, 2).join("; ");
          if ((m.aluno.dificuldades || []).length > 2) {
            difText += " (+" + ((m.aluno.dificuldades || []).length - 2) + ")";
          }

          return (
            "<tr>" +
            '<td class="fw-semibold">' + escapeHtml(m.aluno.nome) + '<div class="small text-muted">RA: ' + escapeHtml(m.aluno.matricula) + " · " + escapeHtml(m.aluno.serie) + "</div></td>" +
            "<td>" + escapeHtml(m.escolaNome) + '<div class="small text-muted">Prof.: ' + escapeHtml(m.profNome) + "</div></td>" +
            '<td class="small">' + escapeHtml(difText || "—") + "</td>" +
            "<td>" + escapeHtml(m.ultimaAtividade) + '<div class="small text-muted">' + escapeHtml(formatDateTime(m.ultimaData)) + "</div></td>" +
            "<td>" + m.partidas + " partida(s)" + '<div class="small text-muted">' + m.xp + " XP</div></td>" +
            "<td>" + taxaBadge + "</td>" +
            '<td class="text-end no-print"><button type="button" class="btn btn-sm btn-outline-brand text-nowrap js-student-detail" data-student-id="' + escapeHtml(m.aluno.id) + '"><i class="bi bi-eye me-1" aria-hidden="true"></i>Detalhes</button></td>' +
            "</tr>"
          );
        })
        .join("");

      tbody.querySelectorAll(".js-student-detail").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var sid = btn.getAttribute("data-student-id");
          var found = metrics.find(function (item) {
            return item.aluno.id === sid;
          });
          if (found) openStudentDetailModal(found, session);
        });
      });
    }

    if (searchInput) searchInput.addEventListener("input", renderTable);
    if (schoolSelect) schoolSelect.addEventListener("change", renderTable);
    if (sortSelect) sortSelect.addEventListener("change", renderTable);

    var printBtn = document.getElementById("btn-print-report");
    if (printBtn) {
      printBtn.addEventListener("click", function () {
        global.print();
      });
    }

    renderTable();
  }

  App.dashboard = {
    init: initDashboardPage,
    computeStudentMetrics: computeStudentMetrics,
    computeClassAccuracy: computeClassAccuracy
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initDashboardPage);
  } else {
    initDashboardPage();
  }
})(window);
