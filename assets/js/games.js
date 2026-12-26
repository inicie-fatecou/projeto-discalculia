/* ==========================================================================
   Discalculando — Motor de Atividades Educativas (assets/js/games.js)
   Etapa 3:
   - 7 atividades do GDD (Readme.pdf, Apêndice 1 e Seção 5.2)
   - Ligar os Pontos corrigido: todos os pontos com coordenadas distintas e
     margem segura dentro do viewBox (sem sobreposição do ponto 1 nem corte)
   - Troca dinâmica do mascote por contexto:
     * coruja-calculadora.png nas 4 operações (+, −, ×, ÷)
     * coruja-geometria.png em Números, Ligar Pontos e Sequência
     * coruja-aprovado.png em acerto
     * coruja-trofeu.png ao concluir rodada/combo
   - Feedback celebrativo (estrelas/confetes leves respeitando
     prefers-reduced-motion, flash verde, combo/XP e som via Web Audio API)
   ========================================================================== */

(function (global) {
  "use strict";

  var App = (global.DiscalculandoApp = global.DiscalculandoApp || {});

  var SOUND_PREF_KEY = "discalculando_sound_enabled_v1";
  var TTS_PREF_KEY = "discalculando_tts_enabled_v1";

  var SPRITES = {
    calculadora: "../assets/img/sprites/coruja-calculadora.png",
    geometria: "../assets/img/sprites/coruja-geometria.png",
    aprovado: "../assets/img/sprites/coruja-aprovado.png",
    trofeu: "../assets/img/sprites/coruja-trofeu.png",
    anotando: "../assets/img/sprites/coruja-anotando.png",
    joinha: "../assets/img/sprites/coruja-joinha.png"
  };

  var HOW_TO_TIPS = {
    numeros: {
      title: "Como fazer — Conhecendo os Números",
      tip: "Conte as bolinhas amarelas uma por uma e observe o desenho do número. Clique nas setas ou escolha qualquer algarismo de 0 a 9 lá embaixo.",
      missHint: "Conte devagar as bolinhas amarelas na lousa."
    },
    "ligar-pontos": {
      title: "Como fazer — Ligar os Pontos",
      tip: "Procure o ponto amarelo que está piscando e clique na ordem: 1, 2, 3... até completar toda a figura!",
      missHint: "Olhe a dica 'Próximo ponto' logo abaixo do quadro — ele está brilhando em amarelo!"
    },
    sequencia: {
      title: "Como fazer — Números em Sequência",
      tip: "Coloque do menor para o maior! Olhe todos os cartões de baixo e clique sempre no menor número que ainda falta.",
      missHint: "Compare os cartões de baixo: qual deles vem primeiro na contagem (0, 1, 2, 3...)?"
    },
    adicao: {
      title: "Como fazer — Adição (+)",
      tip: "Somar é JUNTAR! Conte as bolinhas do primeiro grupo e continue contando junto com as bolinhas do segundo grupo.",
      missHint: "Dica: junte os dois grupos de bolinhas amarelas e conte todas juntas!"
    },
    subtracao: {
      title: "Como fazer — Subtração (−)",
      tip: "Subtrair é TIRAR! Comece pelo total de bolinhas e conte apenas as bolinhas que ficaram sem o X riscado.",
      missHint: "Dica: conte somente as bolinhas amarelas que NÃO estão riscadas com X."
    },
    multiplicacao: {
      title: "Como fazer — Multiplicação (×)",
      tip: "Multiplicar é somar grupos iguais! Conte quantas bolinhas existem no total juntando todos os grupinhos.",
      missHint: "Dica: olhe os grupinhos destacados na lousa e some um grupo de cada vez!"
    },
    divisao: {
      title: "Como fazer — Divisão (÷)",
      tip: "Dividir é repartir em partes iguais! Pense em quantas bolinhas cabem em cada grupo para todos ficarem com a mesma quantidade.",
      missHint: "Dica: observe os grupos iguais na lousa — quantas bolinhas há em cada caixinha?"
    }
  };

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

  // Todos os pontos têm coordenadas únicas (distância >= 50px) dentro de viewBox 340x230
  // com área segura x ∈ [48, 292] e y ∈ [38, 192] — zero corte ou sobreposição.
  var DOT_PUZZLES = [
    {
      title: "Número 0 (Oval)",
      digit: 0,
      hint: "Ligue os pontos de 1 até 8 em volta para formar o número 0 (oval)!",
      closeLoop: true,
      points: [
        { x: 170, y: 39 },
        { x: 217, y: 61 },
        { x: 236, y: 115 },
        { x: 217, y: 169 },
        { x: 170, y: 191 },
        { x: 123, y: 169 },
        { x: 104, y: 115 },
        { x: 123, y: 61 }
      ]
    },
    {
      title: "Número 1",
      digit: 1,
      hint: "Clique nos pontos de 1 até 5 na ordem para desenhar o número 1!",
      closeLoop: false,
      points: [
        { x: 126, y: 76 },
        { x: 174, y: 40 },
        { x: 174, y: 186 },
        { x: 118, y: 186 },
        { x: 230, y: 186 }
      ]
    },
    {
      title: "Número 4",
      digit: 4,
      hint: "Ligue de 1 até 5 na ordem para traçar o número 4!",
      closeLoop: false,
      points: [
        { x: 124, y: 46 },
        { x: 124, y: 122 },
        { x: 218, y: 122 },
        { x: 218, y: 46 },
        { x: 218, y: 188 }
      ]
    },
    {
      title: "Número 7",
      digit: 7,
      hint: "Siga a sequência de 1 a 4 para traçar o número 7!",
      closeLoop: false,
      points: [
        { x: 114, y: 46 },
        { x: 230, y: 46 },
        { x: 178, y: 118 },
        { x: 144, y: 188 }
      ]
    },
    {
      title: "Triângulo",
      digit: null,
      hint: "Ligue os 3 pontos em ordem para formar um triângulo perfeito!",
      closeLoop: true,
      points: [
        { x: 170, y: 42 },
        { x: 256, y: 184 },
        { x: 84, y: 184 }
      ]
    },
    {
      title: "Número 2",
      digit: 2,
      hint: "Conecte de 1 a 5 para desenhar o número 2!",
      closeLoop: false,
      points: [
        { x: 120, y: 72 },
        { x: 174, y: 42 },
        { x: 226, y: 78 },
        { x: 120, y: 184 },
        { x: 232, y: 184 }
      ]
    }
  ];

  var state = {
    level: "fund1",
    activity: "numeros",
    xp: 0,
    streak: 0,
    bestStreak: 0,
    soundEnabled: true,
    ttsEnabled: false,
    howToOpen: false,
    currentNumber: 1,
    dotPuzzleIndex: 0,
    dotNextStep: 0,
    seqRound: 0,
    seqExpected: [],
    seqPlaced: [],
    seqPool: [],
    currentOp: null,
    mascotTimer: null,
    activeSessionId: null,
    roundHits: 0,
    roundMisses: 0,
    roundXp: 0,
    roundBestCombo: 0
  };

  var audioCtx = null;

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

  function prefersReducedMotion() {
    return Boolean(
      global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  // ========================================================================
  // Som curto via Web Audio API (com toggle Som/Mudo persistente)
  // ========================================================================
  function loadSoundPref() {
    try {
      var saved = global.localStorage.getItem(SOUND_PREF_KEY);
      if (saved !== null) state.soundEnabled = saved === "true";
    } catch (_e) {
      state.soundEnabled = true;
    }
  }

  function saveSoundPref() {
    try {
      global.localStorage.setItem(SOUND_PREF_KEY, String(state.soundEnabled));
    } catch (_e) {
      /* ignore */
    }
  }

  function getAudioContext() {
    if (!audioCtx) {
      var Ctx = global.AudioContext || global.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(function () {});
    }
    return audioCtx;
  }

  function playTone(ctx, freq, startOffset, duration, gainPeak, type) {
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || "triangle";
    osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime + startOffset);
    gain.gain.exponentialRampToValueAtTime(gainPeak, ctx.currentTime + startOffset + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startOffset + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + startOffset);
    osc.stop(ctx.currentTime + startOffset + duration + 0.02);
  }

  function playSound(kind) {
    if (!state.soundEnabled) return;
    var ctx = getAudioContext();
    if (!ctx) return;

    if (kind === "hit") {
      playTone(ctx, 523.25, 0, 0.12, 0.14, "triangle");     // C5
      playTone(ctx, 659.25, 0.08, 0.14, 0.14, "triangle");  // E5
      playTone(ctx, 783.99, 0.16, 0.2, 0.16, "triangle");   // G5
    } else if (kind === "fanfare") {
      playTone(ctx, 523.25, 0, 0.11, 0.14, "triangle");     // C5
      playTone(ctx, 659.25, 0.09, 0.11, 0.14, "triangle");  // E5
      playTone(ctx, 783.99, 0.18, 0.12, 0.15, "triangle");  // G5
      playTone(ctx, 1046.5, 0.28, 0.3, 0.18, "sine");       // C6
    } else if (kind === "miss") {
      playTone(ctx, 329.63, 0, 0.12, 0.09, "sine");         // E4
      playTone(ctx, 261.63, 0.1, 0.16, 0.08, "sine");       // C4
    }
  }

  function updateSoundButton() {
    var btn = document.getElementById("btn-toggle-sound");
    if (!btn) return;
    btn.setAttribute("aria-pressed", state.soundEnabled ? "true" : "false");
    btn.innerHTML = state.soundEnabled
      ? '<span aria-hidden="true">🔊</span> Som ligado'
      : '<span aria-hidden="true">🔇</span> Sem som';
  }

  // ========================================================================
  // Apoio auditivo opcional via Web Speech API (speechSynthesis · pt-BR)
  // Desligado por padrão e respeita o botão de mudo (soundEnabled)
  // ========================================================================
  function isSpeechSupported() {
    return Boolean(global.speechSynthesis && typeof global.SpeechSynthesisUtterance === "function");
  }

  function loadTtsPref() {
    try {
      var saved = global.localStorage.getItem(TTS_PREF_KEY);
      state.ttsEnabled = saved === "true";
    } catch (_e) {
      state.ttsEnabled = false;
    }
  }

  function saveTtsPref() {
    try {
      global.localStorage.setItem(TTS_PREF_KEY, String(state.ttsEnabled));
    } catch (_e) {
      /* ignore */
    }
  }

  function stopSpeech() {
    if (!isSpeechSupported()) return;
    try {
      global.speechSynthesis.cancel();
    } catch (_e) {
      /* ignore */
    }
  }

  function speakText(text, options) {
    var opts = options || {};
    if (!isSpeechSupported()) return;
    if (!state.soundEnabled) return;
    if (!opts.force && !state.ttsEnabled) return;

    var clean = String(text || "").replace(/\s+/g, " ").trim();
    if (!clean) return;

    try {
      global.speechSynthesis.cancel();
      var utter = new global.SpeechSynthesisUtterance(clean);
      utter.lang = "pt-BR";
      utter.rate = 0.96;
      utter.pitch = 1.02;
      if (opts.delayMs) {
        setTimeout(function () {
          if (!state.soundEnabled || (!opts.force && !state.ttsEnabled)) return;
          global.speechSynthesis.speak(utter);
        }, opts.delayMs);
      } else {
        global.speechSynthesis.speak(utter);
      }
    } catch (_e) {
      /* ignore speechSynthesis runtime errors */
    }
  }

  function updateTtsButton() {
    var btn = document.getElementById("btn-toggle-tts");
    var readBtn = document.getElementById("btn-read-owl");
    if (!isSpeechSupported()) {
      if (btn) {
        btn.disabled = true;
        btn.setAttribute("aria-pressed", "false");
        btn.title = "Seu navegador não suporta leitura de voz (speechSynthesis).";
        btn.innerHTML = '<span aria-hidden="true">🗣️</span> Voz indisponível';
      }
      if (readBtn) readBtn.classList.add("d-none");
      return;
    }

    if (btn) {
      var effectivelyOn = state.ttsEnabled && state.soundEnabled;
      btn.setAttribute("aria-pressed", effectivelyOn ? "true" : "false");
      if (!state.soundEnabled && state.ttsEnabled) {
        btn.innerHTML = '<span aria-hidden="true">🔇</span> Leitura pausada';
        btn.title = "Ative o som para ouvir a leitura de voz.";
      } else if (state.ttsEnabled) {
        btn.innerHTML = '<span aria-hidden="true">🗣️</span> Leitura: ligada';
        btn.title = "Clique para desativar a leitura automática de enunciados e feedback.";
      } else {
        btn.innerHTML = '<span aria-hidden="true">🗣️</span> Leitura: desligada';
        btn.title = "Ativar leitura em voz alta do enunciado e feedback (speechSynthesis).";
      }
    }

    if (readBtn) {
      readBtn.disabled = !state.soundEnabled;
      readBtn.title = state.soundEnabled
        ? "Ouvir a mensagem atual em voz alta"
        : "Ative o som para ouvir a leitura";
    }
  }

  // ========================================================================
  // Mascote contextual e Recompensas visuais
  // ========================================================================
  function getContextMascot() {
    var ops = ["adicao", "subtracao", "multiplicacao", "divisao"];
    if (ops.indexOf(state.activity) !== -1) {
      return {
        src: SPRITES.calculadora,
        alt: "Coruja mascote com calculadora nas operações matemáticas"
      };
    }
    return {
      src: SPRITES.geometria,
      alt: "Coruja mascote com régua e compasso nas atividades de números e formas"
    };
  }

  function setMascotVisual(src, alt, animKind) {
    var img = document.getElementById("owl-coach-img");
    if (!img) return;
    img.src = src;
    img.alt = alt;
    img.classList.remove("mascote-coach-img--celebrate", "mascote-coach-img--nudge");
    if (animKind && !prefersReducedMotion()) {
      void img.offsetWidth;
      img.classList.add(animKind === "nudge" ? "mascote-coach-img--nudge" : "mascote-coach-img--celebrate");
    }
  }

  function restoreContextMascot() {
    if (state.mascotTimer) {
      clearTimeout(state.mascotTimer);
      state.mascotTimer = null;
    }
    var ctxM = getContextMascot();
    setMascotVisual(ctxM.src, ctxM.alt, false);
  }

  function showTemporaryMascot(kind, durationMs) {
    if (state.mascotTimer) clearTimeout(state.mascotTimer);
    if (kind === "trofeu") {
      setMascotVisual(SPRITES.trofeu, "Coruja mascote comemorando com troféu dourado", "celebrate");
    } else if (kind === "joinha") {
      setMascotVisual(SPRITES.joinha, "Coruja mascote fazendo sinal de positivo", "celebrate");
    } else if (kind === "anotando") {
      setMascotVisual(SPRITES.anotando, "Coruja mascote anotando uma dica acolhedora para ajudar", "nudge");
    } else {
      setMascotVisual(SPRITES.aprovado, "Coruja mascote aprovando o acerto", "celebrate");
    }
    state.mascotTimer = setTimeout(function () {
      restoreContextMascot();
    }, durationMs || 2400);
  }

  function renderHowToTip(shouldHighlight) {
    var box = document.getElementById("owl-howto-box");
    var btn = document.getElementById("btn-how-to-do");
    var info = HOW_TO_TIPS[state.activity] || HOW_TO_TIPS.numeros;

    if (btn) {
      btn.setAttribute("aria-expanded", state.howToOpen ? "true" : "false");
      btn.classList.toggle("btn-warning", state.howToOpen);
      btn.classList.toggle("text-dark", state.howToOpen);
      btn.classList.toggle("btn-outline-warning", !state.howToOpen);
    }

    if (box) {
      if (state.howToOpen) {
        box.innerHTML = "<strong>" + info.title + ":</strong> " + info.tip;
        box.classList.remove("d-none");
      } else {
        box.classList.add("d-none");
        box.innerHTML = "";
      }
    }

    var guide = document.querySelector(".chalk-visual-guide");
    if (guide) {
      var activeHighlight = state.howToOpen || Boolean(shouldHighlight);
      guide.classList.toggle("chalk-visual-guide--highlight", activeHighlight);
      if (activeHighlight) {
        guide.classList.remove("d-none");
      }
    }
  }

  function setOwlMessage(text, speechOpts) {
    var bubble = document.getElementById("owl-speech-text");
    if (bubble) bubble.textContent = text;
    if (speechOpts && speechOpts.silent) return;
    speakText(text, speechOpts);
  }

  function updateScoreboard(toastText) {
    var scoreEl = document.getElementById("game-score");
    var streakEl = document.getElementById("game-streak");
    var scorePill = document.getElementById("game-score-pill");
    var xpToast = document.getElementById("game-xp-toast");
    if (scoreEl) scoreEl.textContent = String(state.xp);
    if (streakEl) streakEl.textContent = String(state.streak);
    if (scorePill && toastText && !prefersReducedMotion()) {
      scorePill.classList.remove("xp-badge-pop");
      void scorePill.offsetWidth;
      scorePill.classList.add("xp-badge-pop");
    }
    if (xpToast) {
      xpToast.classList.remove("xp-toast--celebrate");
      if (toastText) {
        xpToast.textContent = toastText;
        xpToast.classList.remove("d-none");
        if (!prefersReducedMotion()) {
          void xpToast.offsetWidth;
          xpToast.classList.add("xp-toast--celebrate");
        }
      } else {
        xpToast.classList.add("d-none");
      }
    }
  }

  function triggerButtonShake(btn) {
    if (!btn || prefersReducedMotion()) return;
    btn.classList.remove("btn-wrong-shake");
    void btn.offsetWidth;
    btn.classList.add("btn-wrong-shake");
  }

  function spawnCelebration(isTrophy) {
    var board = document.getElementById("game-board-wrapper");
    var confettiLayer = document.getElementById("game-confetti-layer");

    if (board && !prefersReducedMotion()) {
      board.classList.remove("board-stage--hit");
      void board.offsetWidth;
      board.classList.add("board-stage--hit");
    }

    if (!confettiLayer || prefersReducedMotion()) return;

    var symbols = isTrophy ? ["★", "✦", "★", "●", "✦"] : ["★", "✦", "●"];
    var colors = ["#f3df7c", "#a7d7b8", "#ffffff", "#ffb703", "#64dfdf"];
    var count = isTrophy ? 20 : 12;

    for (var i = 0; i < count; i++) {
      var el = document.createElement("span");
      el.className = "confetti-piece";
      el.textContent = symbols[i % symbols.length];
      el.style.color = colors[i % colors.length];
      el.style.left = randInt(18, 82) + "%";
      el.style.setProperty("--dx", randInt(-110, 110) + "px");
      el.style.setProperty("--dy", randInt(60, 180) + "px");
      el.style.setProperty("--rot", randInt(-220, 220) + "deg");
      confettiLayer.appendChild(el);
      (function (node) {
        setTimeout(function () {
          if (node.parentNode) node.parentNode.removeChild(node);
        }, 1150);
      })(el);
    }
  }

  // ========================================================================
  // Persistência de Sessões de Jogo (gameSessions) e Mini-Resumo do Aluno
  // ========================================================================
  var ACTIVITY_LABELS = {
    numeros: "Conhecendo os Números",
    "ligar-pontos": "Ligar os Pontos",
    sequencia: "Números em Sequência",
    adicao: "Adição (+)",
    subtracao: "Subtração (−)",
    multiplicacao: "Multiplicação (×)",
    divisao: "Divisão (÷)"
  };

  function resetRoundTracking() {
    state.activeSessionId = null;
    state.roundHits = 0;
    state.roundMisses = 0;
    state.roundXp = 0;
    state.roundBestCombo = 0;
  }

  function persistCurrentRoundSession(finalize) {
    if (!App.storage) return;
    if (state.roundHits === 0 && state.roundMisses === 0) return;

    var session = App.storage.getSession();
    var payload = {
      alunoId: session && session.perfil === "aluno" ? session.id : null,
      usuarioLogin: session ? session.login : "visitante",
      usuarioNome: session ? session.nome : "Visitante (prática livre)",
      perfil: session ? session.perfil : "visitante",
      atividade: state.activity,
      nivel: state.level,
      acertos: state.roundHits,
      erros: state.roundMisses,
      xp: state.roundXp,
      comboMax: state.roundBestCombo,
      timestamp: new Date().toISOString()
    };

    if (state.activeSessionId) {
      App.storage.update("gameSessions", state.activeSessionId, payload);
    } else {
      var created = App.storage.create("gameSessions", payload);
      state.activeSessionId = created.id;
    }

    if (finalize) {
      resetRoundTracking();
    }
    renderStudentEvolutionSummary();
  }

  function renderStudentEvolutionSummary() {
    var box = document.getElementById("game-progress-summary");
    if (!box || !App.storage) return;

    var session = App.storage.getSession();
    var all = App.storage.list("gameSessions", { includeInactive: true });
    var mine = all.filter(function (gs) {
      if (!session) return gs.usuarioLogin === "visitante";
      if (session.perfil === "aluno") {
        return gs.alunoId === session.id || String(gs.usuarioLogin || "").toLowerCase() === String(session.login || "").toLowerCase();
      }
      return String(gs.usuarioLogin || "").toLowerCase() === String(session.login || "").toLowerCase();
    });

    var totalPartidas = mine.length;
    var totalAcertos = 0;
    var totalErros = 0;
    var totalXp = 0;
    var maxCombo = 0;
    var lastAct = "Nenhuma ainda";

    mine.sort(function (a, b) {
      return String(b.timestamp || "").localeCompare(String(a.timestamp || ""));
    });
    if (mine[0]) {
      lastAct = ACTIVITY_LABELS[mine[0].atividade] || mine[0].atividade;
    }
    mine.forEach(function (g) {
      totalAcertos += Number(g.acertos) || 0;
      totalErros += Number(g.erros) || 0;
      totalXp += Number(g.xp) || 0;
      if ((Number(g.comboMax) || 0) > maxCombo) maxCombo = Number(g.comboMax) || 0;
    });

    var totalTentativas = totalAcertos + totalErros;
    var taxa = totalTentativas > 0 ? Math.round((totalAcertos / totalTentativas) * 100) : 0;
    var who = session ? session.nome + " (" + session.perfil + ")" : "Modo Visitante (faça login para vincular ao seu perfil)";

    var alunoExtraHtml = "";
    if (session && session.perfil === "aluno") {
      var alunoRec = App.storage.getById("alunos", session.id);
      var qtdDif = alunoRec && Array.isArray(alunoRec.dificuldades) ? alunoRec.dificuldades.length : 0;
      alunoExtraHtml =
        '<a href="../TelaPerfil/index.html#perfil-aluno-panel" class="btn btn-sm btn-outline-brand text-nowrap">' +
        "Meus Pontos e Dificuldades" +
        (qtdDif > 0 ? " (" + qtdDif + ")" : "") +
        "</a>";
    }

    box.innerHTML =
      '<div class="d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-2">' +
      '  <div>' +
      '    <div class="small fw-bold" style="color: var(--board-bg-deep);">Sua Evolução — ' + who + "</div>" +
      '    <div class="small text-muted">Última atividade registrada: <strong>' + lastAct + "</strong></div>" +
      "  </div>" +
      '  <div class="d-flex flex-wrap align-items-center gap-2 small">' +
      '    <span class="badge text-bg-light border text-dark py-2 px-2">Partidas: <strong>' + totalPartidas + "</strong></span>" +
      '    <span class="badge text-bg-light border text-dark py-2 px-2">Acerto: <strong>' + taxa + "%</strong></span>" +
      '    <span class="badge text-bg-light border text-dark py-2 px-2">XP acumulado: <strong>' + totalXp + "</strong></span>" +
      '    <span class="badge text-bg-light border text-dark py-2 px-2">Melhor combo: <strong>×' + maxCombo + "</strong></span>" +
      alunoExtraHtml +
      "  </div>" +
      "</div>";
  }

  function registerHit(msg, options) {
    var opts = options || {};
    var gained = opts.xpGain || 10;
    state.xp += gained;
    state.streak += 1;
    if (state.streak > state.bestStreak) state.bestStreak = state.streak;

    state.roundHits += 1;
    state.roundXp += gained;
    if (state.streak > state.roundBestCombo) state.roundBestCombo = state.streak;

    var isTrophy = Boolean(opts.isRoundComplete) || (state.streak > 0 && state.streak % 3 === 0);
    var celebSprites = ["trofeu", "aprovado", "joinha"];
    var mascotKind = isTrophy ? "trofeu" : celebSprites[(state.streak - 1) % celebSprites.length];
    var badgePrefix = isTrophy ? "🏆 Excelente!" : "★ Muito bem!";
    var toast = badgePrefix + " +" + gained + " XP" + (state.streak >= 2 ? " · Combo ×" + state.streak + "!" : "");

    updateScoreboard(toast);
    setOwlMessage(msg || "Muito bem! Você acertou!", { delayMs: 260 });
    showTemporaryMascot(mascotKind, isTrophy ? 3200 : 2400);
    spawnCelebration(isTrophy);
    playSound(isTrophy ? "fanfare" : "hit");

    persistCurrentRoundSession(Boolean(opts.isRoundComplete));
  }

  function registerMiss(msg) {
    state.streak = 0;
    state.roundMisses += 1;
    updateScoreboard("");

    if (!state.soundEnabled) {
      stopSpeech();
    }

    var tipInfo = HOW_TO_TIPS[state.activity];
    var friendlyMsg = msg || "Sem pressa, vamos tentar juntos!";
    if (tipInfo && tipInfo.missHint && friendlyMsg.indexOf(tipInfo.missHint) === -1) {
      friendlyMsg = friendlyMsg + " " + tipInfo.missHint;
    }

    showTemporaryMascot("anotando", 3000);
    setOwlMessage(friendlyMsg);
    playSound("miss");

    var guide = document.querySelector(".chalk-visual-guide");
    if (guide) {
      guide.classList.remove("d-none");
      guide.classList.add("chalk-visual-guide--highlight");
    }

    persistCurrentRoundSession(false);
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

  function renderEqualGroupsVisual(groupCount, perGroup) {
    var shownGroups = Math.min(groupCount, 6);
    var html = '<div class="d-flex flex-wrap justify-content-center gap-2" aria-hidden="true">';
    for (var g = 0; g < shownGroups; g++) {
      html += '<div class="chalk-group-box">' + renderVisualDots(perGroup, 0) + "</div>";
    }
    if (groupCount > shownGroups) {
      html += '<span class="small text-white-50 align-self-center">+' + (groupCount - shownGroups) + " grupo(s)</span>";
    }
    html += "</div>";
    return html;
  }

  var NORMAL_NUMBER_FILES = {
    "0": "numero 0 - normal.jpeg",
    "1": "numero 1 - normal.jpeg",
    "2": "numero 2- normal.jpeg",
    "3": "numero 3 - normal.jpeg",
    "4": "numero 4 - normal.jpeg",
    "5": "numero 5- normal.jpeg",
    "6": "numero 6- normal.jpeg",
    "7": "numero 7 - normal.jpeg",
    "8": "numero 8 - normal.jpeg",
    "9": "numero 9 - normal.jpeg"
  };

  function getNumberSpritePath(digit) {
    return "../assets/img/numbers/numero-" + digit + ".png";
  }

  function getNormalNumberPath(digit) {
    var fileName = NORMAL_NUMBER_FILES[String(digit)];
    if (!fileName) return getNumberSpritePath(digit);
    return "../assets/img/numbers/" + encodeURIComponent(fileName);
  }

  function handleNumberImgError(imgEl, digit, size) {
    if (!imgEl || !imgEl.parentNode) return;
    var variant = imgEl.getAttribute("data-number-variant");
    var step = imgEl.getAttribute("data-fallback-step") || "";

    // 1º fallback: se falhar o JPEG normal, cai para o PNG temático numero-${n}.png
    if (variant === "normal" && step !== "png") {
      imgEl.setAttribute("data-fallback-step", "png");
      imgEl.className = "pixel-art number-sprite";
      imgEl.src = getNumberSpritePath(digit);
      return;
    }

    // 2º fallback: badge SVG/textual acessível
    var px = Number(size) || 40;
    var span = document.createElement("span");
    span.className = "number-sprite-fallback";
    span.setAttribute("role", "img");
    span.setAttribute("aria-label", "Número " + digit);
    span.style.width = px + "px";
    span.style.height = px + "px";
    span.innerHTML =
      '<svg viewBox="0 0 48 48" width="' + px + '" height="' + px + '" aria-hidden="true">' +
      '<rect x="2" y="2" width="44" height="44" rx="10" fill="rgba(23,89,53,0.18)" stroke="#f3df7c" stroke-width="2.5"></rect>' +
      '<text x="24" y="33" text-anchor="middle" font-size="26" font-weight="800" fill="#f3df7c">' + digit + "</text>" +
      "</svg>";
    imgEl.parentNode.replaceChild(span, imgEl);
  }

  function renderNumberSpriteHtml(value, options) {
    var opts = options || {};
    var size = Number(opts.size) || 44;
    var decorative = Boolean(opts.decorative);
    var isNormal = opts.variant === "normal";
    var surface = opts.surface === "chalk" ? "chalk" : "light";
    var digits = String(Math.max(0, Math.floor(Number(value) || 0))).split("");
    var imgs = digits
      .map(function (d) {
        var alt = decorative ? "" : "Número " + d;
        var ariaHidden = decorative ? ' aria-hidden="true"' : "";
        var src = isNormal ? getNormalNumberPath(d) : getNumberSpritePath(d);
        var cls = isNormal
          ? "number-normal number-normal--" + surface
          : "pixel-art number-sprite";
        var variantAttr = isNormal ? ' data-number-variant="normal"' : ' data-number-variant="pixel"';
        return (
          '<img src="' +
          src +
          '" alt="' +
          alt +
          '"' +
          ariaHidden +
          variantAttr +
          ' class="' +
          cls +
          '" width="' +
          size +
          '" height="' +
          size +
          '" onerror="window.DiscalculandoApp&&window.DiscalculandoApp.games&&window.DiscalculandoApp.games.handleNumberImgError(this,\'' +
          d +
          "'," +
          size +
          ')">'
        );
      })
      .join("");

    if (digits.length === 1) return imgs;
    return '<span class="number-sprite-group" aria-label="Número ' + value + '">' + imgs + "</span>";
  }

  // ========================================================================
  // 1. Conhecendo os Números (0–9)
  // ========================================================================
  function renderNumeros(stage) {
    var n = state.currentNumber;
    var quickStripHtml = "";
    for (var d = 0; d <= 9; d++) {
      var activeCls = d === n ? " btn-light border-warning" : " btn-outline-light";
      quickStripHtml +=
        '<button type="button" class="btn btn-sm p-1 js-num-pick' + activeCls + '" data-pick="' + d + '" aria-label="Mostrar número ' + d + '" aria-pressed="' + (d === n ? "true" : "false") + '">' +
        renderNumberSpriteHtml(d, { size: 30, decorative: true }) +
        "</button>";
    }

    stage.innerHTML =
      '<div class="text-center">' +
      '  <h2 class="h4 fw-bold mb-1">Vamos conhecer os números?</h2>' +
      '  <p class="small text-white-50 mb-4">Use os botões, clique em um algarismo ou use as setas ← e → do teclado para explorar de 0 a 9.</p>' +
      '  <div class="d-flex align-items-center justify-content-center gap-3 gap-md-5 mb-3">' +
      '    <button type="button" class="btn btn-outline-light game-nav-btn" id="btn-num-prev" aria-label="Número anterior">' +
      '      <img src="../assets/img/sprites/botao-voltar.png" alt="" class="pixel-art" width="28" height="28">' +
      "    </button>" +
      '    <div class="game-number-frame">' +
      renderNumberSpriteHtml(n, { size: 116 }) +
      "    </div>" +
      '    <button type="button" class="btn btn-outline-light game-nav-btn" id="btn-num-next" aria-label="Próximo número">' +
      '      <img src="../assets/img/sprites/botao-avancar.png" alt="" class="pixel-art" width="28" height="28">' +
      "    </button>" +
      "  </div>" +
      '  <div class="display-6 fw-bold mb-2" style="color: var(--chalk-accent);">' + NUMBER_WORDS[n] + "</div>" +
      '  <div class="chalk-visual-guide' + (state.howToOpen ? " chalk-visual-guide--highlight" : "") + '">' +
      '    <p class="small mb-2">' + (n === 0 ? "Zero representa nenhuma unidade." : n + (n === 1 ? " unidade:" : " unidades:")) + "</p>" +
      (n > 0 ? renderVisualDots(n, 0) : '<div class="small text-white-50">(vazio)</div>') +
      "  </div>" +
      '  <div class="d-flex flex-wrap justify-content-center gap-1 mt-4" role="group" aria-label="Selecionar número diretamente">' + quickStripHtml + "</div>" +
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
    stage.querySelectorAll(".js-num-pick").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.currentNumber = Number(btn.getAttribute("data-pick"));
        playSound("hit");
        setOwlMessage("Este é o número " + state.currentNumber + " (" + NUMBER_WORDS[state.currentNumber] + ").");
        renderNumeros(stage);
      });
    });
  }

  // ========================================================================
  // 2. Ligar os Pontos (Corrigido — zero sobreposição, traço ordenado, 100% visível)
  // ========================================================================
  function renderLigarPontos(stage) {
    var puzzle = DOT_PUZZLES[state.dotPuzzleIndex % DOT_PUZZLES.length];
    var pts = puzzle.points;
    var completed = state.dotNextStep >= pts.length;

    // Guia pontilhado sutil para orientação espacial
    var guideLinesHtml = "";
    for (var g = 1; g < pts.length; g++) {
      guideLinesHtml +=
        '<line x1="' + pts[g - 1].x + '" y1="' + pts[g - 1].y + '" x2="' + pts[g].x + '" y2="' + pts[g].y + '" stroke="rgba(255,255,255,0.18)" stroke-width="3" stroke-dasharray="5 6" stroke-linecap="round" />';
    }
    if (puzzle.closeLoop && pts.length > 2) {
      guideLinesHtml +=
        '<line x1="' + pts[pts.length - 1].x + '" y1="' + pts[pts.length - 1].y + '" x2="' + pts[0].x + '" y2="' + pts[0].y + '" stroke="rgba(255,255,255,0.18)" stroke-width="3" stroke-dasharray="5 6" stroke-linecap="round" />';
    }

    // Traços confirmados em giz amarelo brilhante (segmento recém-traçado com transição suave)
    var linesHtml = "";
    for (var i = 1; i < state.dotNextStep; i++) {
      var isNewest = i === state.dotNextStep - 1 && !completed;
      linesHtml +=
        '<line x1="' + pts[i - 1].x + '" y1="' + pts[i - 1].y + '" x2="' + pts[i].x + '" y2="' + pts[i].y + '" stroke="#f3df7c" stroke-width="7" stroke-linecap="round"' + (isNewest ? ' class="dot-line-new"' : "") + " />";
    }
    if (completed && puzzle.closeLoop && pts.length > 2) {
      linesHtml +=
        '<line x1="' + pts[pts.length - 1].x + '" y1="' + pts[pts.length - 1].y + '" x2="' + pts[0].x + '" y2="' + pts[0].y + '" stroke="#f3df7c" stroke-width="7" stroke-linecap="round" class="dot-line-new" />';
    }

    // Renderizar pontos ordenando o próximo alvo por cima (z-order SVG)
    var orderedIndices = pts.map(function (_p, idx) { return idx; });
    orderedIndices.sort(function (a, b) {
      var pa = a === state.dotNextStep ? 2 : a < state.dotNextStep ? 0 : 1;
      var pb = b === state.dotNextStep ? 2 : b < state.dotNextStep ? 0 : 1;
      return pa - pb;
    });

    var buttonsHtml = orderedIndices
      .map(function (idx) {
        var pt = pts[idx];
        var done = idx < state.dotNextStep;
        var isNext = idx === state.dotNextStep;
        var fill = done ? "#a7d7b8" : isNext ? "#f3df7c" : "#ffffff";
        var pulseRing = isNext
          ? '<circle cx="' + pt.x + '" cy="' + pt.y + '" r="22" fill="none" stroke="#f3df7c" stroke-width="2.5" class="dot-next-ring" />'
          : "";
        return (
          '<g class="dot-node" data-idx="' + idx + '" tabindex="0" role="button" aria-label="Ponto ' + (idx + 1) + (isNext ? " (próximo)" : "") + '" style="cursor:pointer;">' +
          pulseRing +
          '  <circle cx="' + pt.x + '" cy="' + pt.y + '" r="' + (isNext ? 16 : 14) + '" fill="' + fill + '" stroke="#17211b" stroke-width="3" />' +
          '  <text x="' + pt.x + '" y="' + (pt.y + 5) + '" text-anchor="middle" font-size="14" font-weight="800" fill="#17211b">' + (idx + 1) + "</text>" +
          "</g>"
        );
      })
      .join("");

    var targetBadgeHtml =
      typeof puzzle.digit === "number"
        ? renderNumberSpriteHtml(puzzle.digit, { size: 36, decorative: false })
        : "";

    var refChipHtml =
      typeof puzzle.digit === "number"
        ? '<span class="text-white-50">Etapa:</span>' +
          renderNumberSpriteHtml(puzzle.digit, { size: 28, decorative: true }) +
          '<span class="text-white-50">|</span>'
        : "";

    var nextStepHintHtml = completed
      ? '<div class="d-flex flex-wrap justify-content-center gap-2"><button type="button" class="btn btn-light text-success fw-bold" id="btn-next-dot">Próximo desenho →</button><button type="button" class="btn btn-outline-light btn-sm" id="btn-retry-dot">Recomeçar</button></div>'
      : '<div class="d-flex flex-wrap align-items-center justify-content-center gap-2">' +
        '  <div class="chalk-visual-guide' + (state.howToOpen ? " chalk-visual-guide--highlight" : "") + ' p-1">' +
        '    <div class="d-inline-flex align-items-center justify-content-center gap-2 dot-hint-badge small">' +
        refChipHtml +
        "      <span>Próximo ponto:</span>" +
        renderNumberSpriteHtml(state.dotNextStep + 1, { size: 28, decorative: true }) +
        '      <span><strong style="color: var(--chalk-accent);">' + (state.dotNextStep + 1) + "</strong> de " + pts.length + "</span>" +
        "    </div>" +
        "  </div>" +
        '  <button type="button" class="btn btn-outline-light btn-sm" id="btn-retry-dot">Recomeçar</button>' +
        "</div>";

    stage.innerHTML =
      '<div class="text-center">' +
      '  <div class="d-flex flex-wrap align-items-center justify-content-center gap-2 mb-1">' +
      targetBadgeHtml +
      '    <h2 class="h4 fw-bold mb-0">Ligar os Pontos — ' + puzzle.title + "</h2>" +
      '    <span class="badge text-bg-light text-dark">' + (state.dotPuzzleIndex + 1) + "/" + DOT_PUZZLES.length + "</span>" +
      "  </div>" +
      '  <p class="small text-white-50 mb-3">' + puzzle.hint + "</p>" +
      '  <div class="d-flex justify-content-center mb-3">' +
      '    <svg viewBox="0 0 340 230" class="dot-board-svg" role="img" aria-label="Quadro de ligar os pontos: ' + puzzle.title + '">' +
      guideLinesHtml +
      linesHtml +
      buttonsHtml +
      "    </svg>" +
      "  </div>" +
      nextStepHintHtml +
      "</div>";

    stage.querySelectorAll(".dot-node").forEach(function (node) {
      function handlePick() {
        var idx = Number(node.getAttribute("data-idx"));
        if (idx === state.dotNextStep) {
          state.dotNextStep += 1;
          if (state.dotNextStep >= pts.length) {
            registerHit("Incrível! Você completou o desenho: " + puzzle.title + "!", {
              xpGain: 25,
              isRoundComplete: true
            });
          } else {
            playSound("hit");
            setOwlMessage("Ótimo! Ponto " + state.dotNextStep + " ligado. Agora clique no ponto " + (state.dotNextStep + 1) + ".");
          }
          renderLigarPontos(stage);
        } else if (idx > state.dotNextStep) {
          registerMiss("Vamos na ordem! Procure o ponto " + (state.dotNextStep + 1) + " destacado em amarelo.");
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
        persistCurrentRoundSession(true);
        state.dotPuzzleIndex = (state.dotPuzzleIndex + 1) % DOT_PUZZLES.length;
        state.dotNextStep = 0;
        var nextPuzzle = DOT_PUZZLES[state.dotPuzzleIndex % DOT_PUZZLES.length];
        restoreContextMascot();
        setOwlMessage("Novo desafio: " + nextPuzzle.title + "! " + nextPuzzle.hint);
        renderLigarPontos(stage);
      });
    }
    var retryBtn = document.getElementById("btn-retry-dot");
    if (retryBtn) {
      retryBtn.addEventListener("click", function () {
        persistCurrentRoundSession(true);
        state.dotNextStep = 0;
        restoreContextMascot();
        setOwlMessage("Recomeçando " + puzzle.title + "! Clique no ponto 1.");
        renderLigarPontos(stage);
      });
    }
  }

  // ========================================================================
  // 3. Números em Sequência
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
            ? renderNumberSpriteHtml(val, { size: 42 })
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
          renderNumberSpriteHtml(num, { size: 44, decorative: true }) +
          "</button>"
        );
      })
      .join("");

    stage.innerHTML =
      '<div class="text-center">' +
      '  <h2 class="h4 fw-bold mb-1">Números em Sequência</h2>' +
      '  <p class="small text-white-50 mb-3">Clique nos números abaixo na ordem crescente (do menor para o maior).</p>' +
      '  <div class="chalk-visual-guide' + (state.howToOpen ? " chalk-visual-guide--highlight" : "") + ' mb-3">' +
      '    <div class="d-flex flex-wrap justify-content-center gap-2">' + slotsHtml + "</div>" +
      "  </div>" +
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
            registerHit("Sequência perfeita! Você colocou todos os números em ordem!", {
              xpGain: 25,
              isRoundComplete: true
            });
          } else {
            playSound("hit");
            setOwlMessage("Acertou o " + chosen + "! Qual número vem depois?");
          }
          renderSequencia(stage);
        } else {
          triggerButtonShake(btn);
          registerMiss("Ainda não é o " + chosen + ". Qual é o menor número que falta?");
        }
      });
    });

    var nextBtn = document.getElementById("btn-seq-next");
    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        state.seqRound += 1;
        setupSequenceRound();
        restoreContextMascot();
        setOwlMessage("Agora com mais números! Vamos colocar em ordem crescente.");
        renderSequencia(stage);
      });
    }
    var resetBtn = document.getElementById("btn-seq-reset");
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        setupSequenceRound();
        restoreContextMascot();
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

    var guideCls =
      "chalk-visual-guide mb-3" +
      (state.howToOpen ? " chalk-visual-guide--highlight" : "") +
      (isFund2 && !state.howToOpen ? " d-none" : "");

    if (kind === "adicao") {
      a = isFund2 ? randInt(4, 15) : randInt(1, 6);
      b = isFund2 ? randInt(3, 12) : randInt(1, 5);
      answer = a + b;
      symbol = "+";
      title = "Aprendendo a Adição";
      icon = "../assets/img/sprites/operacao-adicao.png";
      visualHtml =
        '<div class="' + guideCls + '">' +
        '  <div class="d-flex flex-wrap align-items-center justify-content-center gap-3">' +
        renderVisualDots(a, 0) +
        '    <span class="fw-bold fs-4">+</span>' +
        renderVisualDots(b, 0) +
        "  </div>" +
        '  <div class="small text-white-50 mt-1">Junte os dois grupos (' + a + " + " + b + ") e conte o total.</div>" +
        "</div>";
    } else if (kind === "subtracao") {
      a = isFund2 ? randInt(10, 22) : randInt(3, 9);
      b = isFund2 ? randInt(3, a - 1) : randInt(1, a - 1);
      answer = a - b;
      symbol = "−";
      title = "Aprendendo a Subtração";
      icon = "../assets/img/sprites/operacao-subtracao.png";
      visualHtml =
        '<div class="' + guideCls + '">' +
        renderVisualDots(a, b) +
        '  <div class="small text-white-50 mt-1">Comece com ' + a + " e tire " + b + " ponto(s) riscado(s).</div>" +
        "</div>";
    } else if (kind === "multiplicacao") {
      a = isFund2 ? randInt(3, 9) : randInt(2, 4);
      b = isFund2 ? randInt(3, 9) : randInt(1, 4);
      answer = a * b;
      symbol = "×";
      title = "Aprendendo a Multiplicação";
      icon = "../assets/img/sprites/operacao-multiplicacao.png";
      visualHtml =
        '<div class="' + guideCls + '">' +
        renderEqualGroupsVisual(a, b) +
        '  <div class="small text-white-50 mt-2">Pense em <strong>' + a + " grupos</strong> com <strong>" + b + "</strong> unidades em cada.</div>" +
        "</div>";
    } else {
      b = isFund2 ? randInt(2, 9) : randInt(2, 4);
      answer = isFund2 ? randInt(2, 9) : randInt(1, 5);
      a = b * answer;
      symbol = "÷";
      title = "Aprendendo a Divisão";
      icon = "../assets/img/sprites/operacao-divisao.png";
      visualHtml =
        '<div class="' + guideCls + '">' +
        renderEqualGroupsVisual(b, answer) +
        '  <div class="small text-white-50 mt-2">Reparta <strong>' + a + "</strong> igualmente em <strong>" + b + "</strong> grupos.</div>" +
        "</div>";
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
          '<button type="button" class="btn btn-light game-option-btn fw-bold" data-val="' + val + '"' + (op.solved ? " disabled" : "") + ' aria-label="Responder ' + val + '">' +
          renderNumberSpriteHtml(val, { size: 38, decorative: true, variant: "normal", surface: "light" }) +
          '<span class="visually-hidden">' + val + "</span>" +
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
      '  <div class="game-equation my-3 d-flex flex-wrap align-items-center justify-content-center gap-2" aria-live="polite" aria-label="' + op.a + " " + op.symbol + " " + op.b + ' igual a ' + (op.solved ? op.answer : "interrogação") + '">' +
      "    <span>" + renderNumberSpriteHtml(op.a, { size: 52, decorative: true, variant: "normal", surface: "chalk" }) + "</span>" +
      '    <span class="mx-1" style="color: var(--chalk-accent);">' + op.symbol + "</span>" +
      "    <span>" + renderNumberSpriteHtml(op.b, { size: 52, decorative: true, variant: "normal", surface: "chalk" }) + "</span>" +
      '    <span class="mx-1">=</span>' +
      '    <span class="game-answer-box">' + (op.solved ? renderNumberSpriteHtml(op.answer, { size: 46, decorative: true, variant: "normal", surface: "chalk" }) : "?") + "</span>" +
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
          registerHit("Excelente! " + op.a + " " + op.symbol + " " + op.b + " = " + op.answer + "!", {
            xpGain: 15,
            isRoundComplete: false
          });
          renderOperacao(stage, kind);
        } else {
          btn.classList.remove("btn-light");
          btn.classList.add("btn-outline-warning");
          triggerButtonShake(btn);
          registerMiss("Quase! " + val + " não é o resultado. Tente outra opção!");
        }
      });
    });

    var nextBtn = document.getElementById("btn-next-op");
    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        generateOperation(kind);
        restoreContextMascot();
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

    renderHowToTip(false);
  }

  function initGamesPage() {
    if (!document.getElementById("game-board-stage")) return;

    loadSoundPref();
    loadTtsPref();
    updateSoundButton();
    updateTtsButton();

    var soundBtn = document.getElementById("btn-toggle-sound");
    if (soundBtn) {
      soundBtn.addEventListener("click", function () {
        state.soundEnabled = !state.soundEnabled;
        saveSoundPref();
        updateSoundButton();
        if (!state.soundEnabled) {
          stopSpeech();
        } else {
          playSound("hit");
        }
        updateTtsButton();
      });
    }

    var ttsBtn = document.getElementById("btn-toggle-tts");
    if (ttsBtn) {
      ttsBtn.addEventListener("click", function () {
        if (!isSpeechSupported()) return;
        state.ttsEnabled = !state.ttsEnabled;
        saveTtsPref();
        updateTtsButton();
        if (state.ttsEnabled && state.soundEnabled) {
          var bubble = document.getElementById("owl-speech-text");
          speakText(bubble ? bubble.textContent : "Leitura de voz ativada.", { force: true });
        } else {
          stopSpeech();
        }
      });
    }

    var readOwlBtn = document.getElementById("btn-read-owl");
    if (readOwlBtn) {
      readOwlBtn.addEventListener("click", function () {
        var bubble = document.getElementById("owl-speech-text");
        if (bubble && state.soundEnabled) {
          speakText(bubble.textContent, { force: true });
        }
      });
    }

    var howToBtn = document.getElementById("btn-how-to-do");
    if (howToBtn) {
      howToBtn.addEventListener("click", function () {
        state.howToOpen = !state.howToOpen;
        renderHowToTip(state.howToOpen);
        if (state.howToOpen) {
          var info = HOW_TO_TIPS[state.activity] || HOW_TO_TIPS.numeros;
          setOwlMessage(info.tip);
        }
      });
    }

    var params = new URLSearchParams(global.location.search);
    var requested = params.get("atividade");
    var allowed = ["numeros", "ligar-pontos", "sequencia", "adicao", "subtracao", "multiplicacao", "divisao"];
    if (requested && allowed.indexOf(requested) !== -1) {
      state.activity = requested;
    }

    document.querySelectorAll("[data-activity]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        persistCurrentRoundSession(true);
        state.activity = btn.getAttribute("data-activity");
        state.currentOp = null;
        if (state.activity === "sequencia") setupSequenceRound();
        if (state.activity === "ligar-pontos") {
          state.dotNextStep = 0;
          var currentDotPuzzle = DOT_PUZZLES[state.dotPuzzleIndex % DOT_PUZZLES.length];
          restoreContextMascot();
          setOwlMessage("Ligar os Pontos — " + currentDotPuzzle.title + "! " + currentDotPuzzle.hint);
        } else {
          var actTip = HOW_TO_TIPS[state.activity];
          restoreContextMascot();
          setOwlMessage(actTip ? actTip.tip : "Atividade selecionada! Vamos praticar no seu ritmo.");
        }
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
        restoreContextMascot();
        setOwlMessage(
          state.level === "fund1"
            ? "Modo Ensino Fundamental I ativado (apoio visual e unidades)."
            : "Modo Ensino Fundamental II ativado (desafios ampliados)."
        );
        renderCurrentActivity();
      });
    });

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

    updateScoreboard("");
    restoreContextMascot();
    var initTip = HOW_TO_TIPS[state.activity];
    if (initTip) setOwlMessage(initTip.tip, { silent: true });
    renderStudentEvolutionSummary();
    renderCurrentActivity();
  }

  App.games = {
    init: initGamesPage,
    handleNumberImgError: handleNumberImgError,
    renderNumberSpriteHtml: renderNumberSpriteHtml
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initGamesPage);
  } else {
    initGamesPage();
  }
})(window);
