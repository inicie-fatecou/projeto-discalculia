/* ==========================================================================
   Discalculando — Motor de Atividades Educativas (assets/js/games.js)
   Implementa as 7 atividades descritas no GDD (Readme.pdf, Apêndice 1 e
   Seção 5.2, Figs. 32-39):
   1. Conhecendo os Números (0-9)
   2. Ligar os Pontos
   3. Números em Sequência
   4. Adição
   5. Subtração
   6. Multiplicação
   7. Divisão
   ========================================================================== */

(function (global) {
  "use strict";

  var App = (global.DiscalculandoApp = global.DiscalculandoApp || {});

  var NUMBER_WORDS = [
    "ZERO",
    "UM",
    "DOIS",
    "TRÊS",
    "QUATRO",
    "CINCO",
    "SEIS",
    "SETE",
    "OITO",
    "NOVE"
  ];

  // Figuras de Ligar os Pontos (coordenadas em viewBox 320x220)
  var DOT_PUZZLES = [
    {
      title: "Número 1",
      hint: "Clique nos pontos de 1 até 5 para desenhar o número 1!",
      points: [
        { x: 120, y: 78 },
        { x: 162, y: 38 },
        { x: 162, y: 178 },
        { x: 122, y: 178 },
        { x: 202, y: 178 }
      ]
    },
    {
      title: "Número 4",
      hint: "Ligue de 1 até 5 na ordem para formar o número 4!",
      points: [
        { x: 185, y: 40 },
        { x: 112, y: 132 },
        { x: 214, y: 132 },
        { x: 185, y: 40 },
        { x: 185, y: 182 }
      ]
    },
    {
      title: "Número 7",
      hint: "Siga a sequência de 1 a 4 para traçar o número 7!",
      points: [
        { x: 110, y: 46 },
        { x: 214, y: 46 },
        { x: 158, y: 122 },
        { x: 134, y: 182 }
      ]
    },
    {
      title: "Triângulo",
      hint: "Ligue os 4 pontos em ordem para fechar um triângulo!",
      points: [
        { x: 160, y: 34 },
        { x: 244, y: 178 },
        { x: 76, y: 178 },
        { x: 160, y: 34 }
      ]
    }
  ];

  var state = {
    level: "fund1", // "fund1" ou "fund2"
    activity: "numeros",
    score: 0,
    streak: 0,
    currentNumber: 1,
    dotPuzzleIndex: 0,
    dotNextStep: 0,
    seqRound: 0,
    seqExpected: [],
    seqPlaced: [],
    seqPool: [],
    currentOp: null
  };

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function shuffle(arr) {
    var copy = arr.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function setOwlMessage(text) {
    var bubble = document.getElementById("owl-speech-text");
    if (bubble) bubble.textContent = text;
  }

  function updateScoreboard() {
    var scoreEl = document.getElementById("game-score");
    var streakEl = document.getElementById("game-streak");
    if (scoreEl) scoreEl.textContent = String(state.score);
    if (streakEl) streakEl.textContent = String(state.streak);
  }

  function registerHit(msg) {
    state.score += 10;
    state.streak += 1;
    updateScoreboard();
    setOwlMessage(msg || "Muito bem! Você acertou!");
  }

  function registerMiss(msg) {
    state.streak = 0;
    updateScoreboard();
    setOwlMessage(msg || "Quase lá! Tente mais uma vez com calma.");
  }

  function renderVisualDots(count, crossed) {
    var html = '<div class="chalk-dots" aria-hidden="true">';
    var total = Math.min(count, 18);
    for (var i = 0; i < total; i++) {
      var isCrossed = crossed && i >= total - crossed;
      html += '<span class="chalk-dot' + (isCrossed ? " chalk-dot--crossed" : "") + '"></span>';
    }
    html += "</div>";
    return html;
  }

  // ========================================================================
  // 1. Conhecendo os Números (0–9)
  // ========================================================================
  function renderNumeros(stage) {
    var n = state.currentNumber;
    stage.innerHTML =
      '<div class="text-center">' +
      '  <h2 class="h4 fw-bold mb-1">Vamos conhecer os números?</h2>' +
      '  <p class="small text-white-50 mb-4">Use os botões ou as setas ← e → do teclado para explorar os algarismos de 0 a 9.</p>' +
      '  <div class="d-flex align-items-center justify-content-center gap-3 gap-md-5 mb-3">' +
      '    <button type="button" class="btn btn-outline-light game-nav-btn" id="btn-num-prev" aria-label="Número anterior">' +
      '      <img src="../assets/img/sprites/botao-voltar.png" alt="" class="pixel-art" width="28" height="28">' +
      "    </button>" +
      '    <div class="game-number-frame">' +
      '      <img src="../assets/img/sprites/numero-' + n + '.png" alt="Número ' + n + ' em pixel art" class="pixel-art" width="112" height="112">' +
      "    </div>" +
      '    <button type="button" class="btn btn-outline-light game-nav-btn" id="btn-num-next" aria-label="Próximo número">' +
      '      <img src="../assets/img/sprites/botao-avancar.png" alt="" class="pixel-art" width="28" height="28">' +
      "    </button>" +
      "  </div>" +
      '  <div class="display-6 fw-bold mb-2" style="color: var(--chalk-accent);">' + NUMBER_WORDS[n] + "</div>" +
      '  <p class="small mb-3">' + (n === 0 ? "Zero representa nenhuma unidade." : n + (n === 1 ? " unidade:" : " unidades:")) + "</p>" +
      (n > 0 ? renderVisualDots(n, 0) : '<div class="small text-white-50">(vazio)</div>') +
      "</div>";

    document.getElementById("btn-num-prev").addEventListener("click", function () {
      state.currentNumber = (state.currentNumber + 9) % 10;
      setOwlMessage("Este é o número " + state.currentNumber + " (" + NUMBER_WORDS[state.currentNumber] + ").");
      renderNumeros(stage);
    });
    document.getElementById("btn-num-next").addEventListener("click", function () {
      state.currentNumber = (state.currentNumber + 1) % 10;
      setOwlMessage("Este é o número " + state.currentNumber + " (" + NUMBER_WORDS[state.currentNumber] + ").");
      renderNumeros(stage);
    });
  }

  // ========================================================================
  // 2. Ligar os Pontos
  // ========================================================================
  function renderLigarPontos(stage) {
    var puzzle = DOT_PUZZLES[state.dotPuzzleIndex % DOT_PUZZLES.length];
    var pts = puzzle.points;
    var linesHtml = "";
    for (var i = 1; i < state.dotNextStep; i++) {
      linesHtml +=
        '<line x1="' + pts[i - 1].x + '" y1="' + pts[i - 1].y + '" x2="' + pts[i].x + '" y2="' + pts[i].y + '" stroke="#f3df7c" stroke-width="6" stroke-linecap="round" />';
    }

    var buttonsHtml = pts
      .map(function (pt, idx) {
        var done = idx < state.dotNextStep;
        var isNext = idx === state.dotNextStep;
        var fill = done ? "#a7d7b8" : isNext ? "#f3df7c" : "#ffffff";
        return (
          '<g class="dot-node" data-idx="' + idx + '" tabindex="0" role="button" aria-label="Ponto ' + (idx + 1) + '" style="cursor:pointer;">' +
          '  <circle cx="' + pt.x + '" cy="' + pt.y + '" r="' + (isNext ? 16 : 13) + '" fill="' + fill + '" stroke="#17211b" stroke-width="3" />' +
          '  <text x="' + pt.x + '" y="' + (pt.y + 5) + '" text-anchor="middle" font-size="13" font-weight="800" fill="#17211b">' + (idx + 1) + "</text>" +
          "</g>"
        );
      })
      .join("");

    var completed = state.dotNextStep >= pts.length;

    stage.innerHTML =
      '<div class="text-center">' +
      '  <h2 class="h4 fw-bold mb-1">Ligar os Pontos — ' + puzzle.title + "</h2>" +
      '  <p class="small text-white-50 mb-3">' + puzzle.hint + "</p>" +
      '  <div class="d-flex justify-content-center mb-3">' +
      '    <svg viewBox="0 0 320 220" class="dot-board-svg" role="img" aria-label="Quadro de ligar os pontos: ' + puzzle.title + '">' +
      linesHtml +
      buttonsHtml +
      "    </svg>" +
      "  </div>" +
      (completed
        ? '<button type="button" class="btn btn-light text-success fw-bold" id="btn-next-dot">Próximo desenho →</button>'
        : '<div class="small">Próximo ponto: <strong style="color: var(--chalk-accent);">' + (state.dotNextStep + 1) + "</strong> de " + pts.length + "</div>") +
      "</div>";

    stage.querySelectorAll(".dot-node").forEach(function (node) {
      function handlePick() {
        var idx = Number(node.getAttribute("data-idx"));
        if (idx === state.dotNextStep) {
          state.dotNextStep += 1;
          if (state.dotNextStep >= pts.length) {
            registerHit("Incrível! Você completou o desenho: " + puzzle.title + "!");
          } else {
            setOwlMessage("Ótimo! Agora clique no ponto " + (state.dotNextStep + 1) + ".");
          }
          renderLigarPontos(stage);
        } else if (idx > state.dotNextStep) {
          registerMiss("Ops! Vamos na ordem: procure o ponto " + (state.dotNextStep + 1) + ".");
        }
      }
      node.addEventListener("click", handlePick);
      node.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          handlePick();
        }
      });
    });

    var nextBtn = document.getElementById("btn-next-dot");
    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        state.dotPuzzleIndex = (state.dotPuzzleIndex + 1) % DOT_PUZZLES.length;
        state.dotNextStep = 0;
        setOwlMessage("Novo desafio de ligar os pontos! Comece pelo número 1.");
        renderLigarPontos(stage);
      });
    }
  }

  // ========================================================================
  // 3. Números em Sequência (Figs. 36 e 37 do Readme.pdf)
  // ========================================================================
  function setupSequenceRound() {
    var sizes = state.level === "fund1" ? [4, 6, 8] : [6, 8, 10];
    var len = sizes[state.seqRound % sizes.length];
    var start = state.level === "fund1" ? 0 : randInt(0, 1);
    var expected = [];
    for (var i = 0; i < len && start + i <= 9; i++) {
      expected.push(start + i);
    }
    state.seqExpected = expected;
    state.seqPlaced = [];
    state.seqPool = shuffle(expected);
  }

  function renderSequencia(stage) {
    if (state.seqExpected.length === 0) setupSequenceRound();
    var done = state.seqPlaced.length === state.seqExpected.length;

    var slotsHtml = state.seqExpected
      .map(function (_n, idx) {
        var val = state.seqPlaced[idx];
        return (
          '<div class="seq-slot' + (typeof val === "number" ? " seq-slot--filled" : "") + '">' +
          (typeof val === "number"
            ? '<img src="../assets/img/sprites/numero-' + val + '.png" alt="Número ' + val + '" class="pixel-art" width="40" height="40">'
            : '<span class="small text-white-50">?</span>') +
          "</div>"
        );
      })
      .join("");

    var poolHtml = state.seqPool
      .map(function (num) {
        var used = state.seqPlaced.indexOf(num) !== -1;
        return (
          '<button type="button" class="btn btn-light seq-tile' + (used ? " opacity-25" : "") + '" data-num="' + num + '"' + (used ? " disabled" : "") + ' aria-label="Escolher número ' + num + '">' +
          '  <img src="../assets/img/sprites/numero-' + num + '.png" alt="" class="pixel-art" width="42" height="42">' +
          "</button>"
        );
      })
      .join("");

    stage.innerHTML =
      '<div class="text-center">' +
      '  <h2 class="h4 fw-bold mb-1">Números em Sequência</h2>' +
      '  <p class="small text-white-50 mb-3">Clique nos números abaixo na ordem crescente (do menor para o maior).</p>' +
      '  <div class="d-flex flex-wrap justify-content-center gap-2 mb-4">' + slotsHtml + "</div>" +
      '  <div class="d-flex flex-wrap justify-content-center gap-2 mb-4">' + poolHtml + "</div>" +
      (done
        ? '<button type="button" class="btn btn-light text-success fw-bold" id="btn-seq-next">Avançar nível da sequência →</button>'
        : '<button type="button" class="btn btn-sm btn-outline-light" id="btn-seq-reset">Reembaralhar</button>') +
      "</div>";

    stage.querySelectorAll(".seq-tile").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var chosen = Number(btn.getAttribute("data-num"));
        var target = state.seqExpected[state.seqPlaced.length];
        if (chosen === target) {
          state.seqPlaced.push(chosen);
          if (state.seqPlaced.length === state.seqExpected.length) {
            registerHit("Sequência perfeita! Você colocou todos os números em ordem!");
          } else {
            setOwlMessage("Acertou o " + chosen + "! Qual número vem depois?");
          }
          renderSequencia(stage);
        } else {
          registerMiss("Ainda não é o " + chosen + ". Qual é o menor número que falta?");
        }
      });
    });

    var nextBtn = document.getElementById("btn-seq-next");
    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        state.seqRound += 1;
        setupSequenceRound();
        setOwlMessage("Agora com mais números! Vamos colocar em ordem crescente.");
        renderSequencia(stage);
      });
    }
    var resetBtn = document.getElementById("btn-seq-reset");
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        setupSequenceRound();
        renderSequencia(stage);
      });
    }
  }

  // ========================================================================
  // 4 a 7. Operações Aritméticas (+, −, ×, ÷)
  // ========================================================================
  function generateOperation(kind) {
    var a, b, answer, symbol, title, icon, visualHtml;
    var isFund2 = state.level === "fund2";

    if (kind === "adicao") {
      a = isFund2 ? randInt(4, 15) : randInt(1, 6);
      b = isFund2 ? randInt(3, 12) : randInt(1, 5);
      answer = a + b;
      symbol = "+";
      title = "Aprendendo a Adição";
      icon = "../assets/img/sprites/operacao-adicao.png";
      visualHtml = !isFund2
        ? '<div class="d-flex flex-wrap align-items-center justify-content-center gap-3 mb-3">' +
          renderVisualDots(a, 0) +
          '<span class="fw-bold fs-4">+</span>' +
          renderVisualDots(b, 0) +
          "</div>"
        : "";
    } else if (kind === "subtracao") {
      a = isFund2 ? randInt(10, 22) : randInt(3, 9);
      b = isFund2 ? randInt(3, a - 1) : randInt(1, a - 1);
      answer = a - b;
      symbol = "−";
      title = "Aprendendo a Subtração";
      icon = "../assets/img/sprites/operacao-subtracao.png";
      visualHtml = !isFund2
        ? '<div class="mb-3">' + renderVisualDots(a, b) + '<div class="small text-white-50 mt-1">Tire ' + b + " ponto(s) riscado(s).</div></div>"
        : "";
    } else if (kind === "multiplicacao") {
      a = isFund2 ? randInt(3, 9) : randInt(2, 4);
      b = isFund2 ? randInt(3, 9) : randInt(1, 4);
      answer = a * b;
      symbol = "×";
      title = "Aprendendo a Multiplicação";
      icon = "../assets/img/sprites/operacao-multiplicacao.png";
      visualHtml = !isFund2
        ? '<div class="small text-white-50 mb-3">Pense em <strong>' + a + " grupos</strong> com <strong>" + b + "</strong> unidades em cada.</div>"
        : "";
    } else {
      b = isFund2 ? randInt(2, 9) : randInt(2, 4);
      answer = isFund2 ? randInt(2, 9) : randInt(1, 5);
      a = b * answer;
      symbol = "÷";
      title = "Aprendendo a Divisão";
      icon = "../assets/img/sprites/operacao-divisao.png";
      visualHtml = !isFund2
        ? '<div class="small text-white-50 mb-3">Reparta <strong>' + a + "</strong> igualmente em <strong>" + b + "</strong> grupos.</div>"
        : "";
    }

    var optionsSet = {};
    optionsSet[answer] = true;
    var options = [answer];
    var guard = 0;
    while (options.length < 3 && guard < 40) {
      var delta = randInt(-4, 4);
      var candidate = answer + delta;
      if (candidate >= 0 && !optionsSet[candidate]) {
        optionsSet[candidate] = true;
        options.push(candidate);
      }
      guard += 1;
    }

    state.currentOp = {
      kind: kind,
      a: a,
      b: b,
      answer: answer,
      symbol: symbol,
      title: title,
      icon: icon,
      visualHtml: visualHtml,
      options: shuffle(options),
      solved: false
    };
  }

  function renderOperacao(stage, kind) {
    if (!state.currentOp || state.currentOp.kind !== kind) {
      generateOperation(kind);
    }
    var op = state.currentOp;

    var optsHtml = op.options
      .map(function (val) {
        return (
          '<button type="button" class="btn btn-light game-option-btn fw-bold fs-4" data-val="' + val + '"' + (op.solved ? " disabled" : "") + ">" +
          val +
          "</button>"
        );
      })
      .join("");

    stage.innerHTML =
      '<div class="text-center">' +
      '  <div class="d-flex align-items-center justify-content-center gap-2 mb-2">' +
      '    <img src="' + op.icon + '" alt="" class="pixel-art" width="44" height="44" aria-hidden="true">' +
      '    <h2 class="h4 fw-bold mb-0">' + op.title + "</h2>" +
      "  </div>" +
      '  <div class="game-equation my-3" aria-live="polite">' +
      "    <span>" + op.a + "</span>" +
      '    <span class="mx-2" style="color: var(--chalk-accent);">' + op.symbol + "</span>" +
      "    <span>" + op.b + "</span>" +
      '    <span class="mx-2">=</span>' +
      '    <span class="game-answer-box">' + (op.solved ? op.answer : "?") + "</span>" +
      "  </div>" +
      op.visualHtml +
      '  <div class="d-flex flex-wrap justify-content-center gap-3 my-3">' + optsHtml + "</div>" +
      (op.solved
        ? '<button type="button" class="btn btn-light text-success fw-bold mt-2" id="btn-next-op">Nova conta →</button>'
        : "") +
      "</div>";

    stage.querySelectorAll(".game-option-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var val = Number(btn.getAttribute("data-val"));
        if (val === op.answer) {
          op.solved = true;
          registerHit("Excelente! " + op.a + " " + op.symbol + " " + op.b + " = " + op.answer + "!");
          renderOperacao(stage, kind);
        } else {
          btn.classList.remove("btn-light");
          btn.classList.add("btn-outline-warning");
          registerMiss("Quase! " + val + " não é o resultado. Tente outra opção!");
        }
      });
    });

    var nextBtn = document.getElementById("btn-next-op");
    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        generateOperation(kind);
        setOwlMessage("Vamos resolver a próxima conta!");
        renderOperacao(stage, kind);
      });
    }
  }

  // ========================================================================
  // Controlador Principal da TelaJogos
  // ========================================================================
  function renderCurrentActivity() {
    var stage = document.getElementById("game-board-stage");
    if (!stage) return;

    document.querySelectorAll("[data-activity]").forEach(function (btn) {
      var active = btn.getAttribute("data-activity") === state.activity;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });

    if (state.activity === "numeros") renderNumeros(stage);
    else if (state.activity === "ligar-pontos") renderLigarPontos(stage);
    else if (state.activity === "sequencia") renderSequencia(stage);
    else renderOperacao(stage, state.activity);
  }

  function initGamesPage() {
    if (!document.getElementById("game-board-stage")) return;

    // Suporte a ?atividade=adicao (etc.) via query string
    var params = new URLSearchParams(global.location.search);
    var requested = params.get("atividade");
    var allowed = ["numeros", "ligar-pontos", "sequencia", "adicao", "subtracao", "multiplicacao", "divisao"];
    if (requested && allowed.indexOf(requested) !== -1) {
      state.activity = requested;
    }

    document.querySelectorAll("[data-activity]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.activity = btn.getAttribute("data-activity");
        state.currentOp = null;
        if (state.activity === "sequencia") setupSequenceRound();
        if (state.activity === "ligar-pontos") state.dotNextStep = 0;
        setOwlMessage("Atividade selecionada! Vamos praticar no seu ritmo.");
        renderCurrentActivity();
      });
    });

    document.querySelectorAll("[data-level]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.level = btn.getAttribute("data-level");
        document.querySelectorAll("[data-level]").forEach(function (b) {
          var isAct = b.getAttribute("data-level") === state.level;
          b.classList.toggle("btn-brand", isAct);
          b.classList.toggle("btn-outline-brand", !isAct);
          b.setAttribute("aria-pressed", isAct ? "true" : "false");
        });
        state.currentOp = null;
        setupSequenceRound();
        setOwlMessage(
          state.level === "fund1"
            ? "Modo Ensino Fundamental I ativado (apoio visual e unidades)."
            : "Modo Ensino Fundamental II ativado (desafios ampliados)."
        );
        renderCurrentActivity();
      });
    });

    // Navegação por setas na atividade "Conhecendo os Números" (GDD seção 6)
    document.addEventListener("keydown", function (ev) {
      if (state.activity !== "numeros") return;
      if (ev.key === "ArrowLeft") {
        var prev = document.getElementById("btn-num-prev");
        if (prev) prev.click();
      } else if (ev.key === "ArrowRight") {
        var next = document.getElementById("btn-num-next");
        if (next) next.click();
      }
    });

    updateScoreboard();
    renderCurrentActivity();
  }

  App.games = { init: initGamesPage };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initGamesPage);
  } else {
    initGamesPage();
  }
})(window);
