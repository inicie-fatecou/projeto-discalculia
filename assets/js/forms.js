/* ==========================================================================
   Discalculando — Camada de Formulários, Máscaras e UI (assets/js/forms.js)
   Integra storage.js + rules.js nas telas de Login e Cadastros com:
   - Máscaras em tempo real (CNPJ, CEP, telefone, matrícula)
   - Validação acessível em PT-BR com feedback aria-live="polite"
   - CRUD completo com listagem alfabética (RN07), imutabilidade na edição
     (RN05), N:N de escolas (RN03) e confirmação por senha (RN08)
   ========================================================================== */

(function (global) {
  "use strict";

  var App = (global.DiscalculandoApp = global.DiscalculandoApp || {});

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // ========================================================================
  // Máscaras e Normalização
  // ========================================================================
  function maskCNPJ(value) {
    var d = String(value || "").replace(/\D/g, "").slice(0, 14);
    if (d.length <= 2) return d;
    if (d.length <= 5) return d.slice(0, 2) + "." + d.slice(2);
    if (d.length <= 8) return d.slice(0, 2) + "." + d.slice(2, 5) + "." + d.slice(5);
    if (d.length <= 12) {
      return d.slice(0, 2) + "." + d.slice(2, 5) + "." + d.slice(5, 8) + "/" + d.slice(8);
    }
    return (
      d.slice(0, 2) +
      "." +
      d.slice(2, 5) +
      "." +
      d.slice(5, 8) +
      "/" +
      d.slice(8, 12) +
      "-" +
      d.slice(12)
    );
  }

  function maskCEP(value) {
    var d = String(value || "").replace(/\D/g, "").slice(0, 8);
    if (d.length <= 5) return d;
    return d.slice(0, 5) + "-" + d.slice(5);
  }

  function maskPhone(value) {
    var d = String(value || "").replace(/\D/g, "").slice(0, 11);
    if (d.length === 0) return "";
    if (d.length <= 2) return "(" + d;
    if (d.length <= 6) return "(" + d.slice(0, 2) + ") " + d.slice(2);
    if (d.length <= 10) return "(" + d.slice(0, 2) + ") " + d.slice(2, 6) + "-" + d.slice(6);
    return "(" + d.slice(0, 2) + ") " + d.slice(2, 7) + "-" + d.slice(7);
  }

  function maskMatricula(value) {
    return String(value || "").toUpperCase().replace(/\s+/g, "").slice(0, 20);
  }

  function bindMasks(root) {
    var scope = root || document;
    var inputs = scope.querySelectorAll("[data-mask]");
    inputs.forEach(function (input) {
      var kind = input.getAttribute("data-mask");
      input.addEventListener("input", function () {
        if (kind === "cnpj") input.value = maskCNPJ(input.value);
        else if (kind === "cep") input.value = maskCEP(input.value);
        else if (kind === "phone") input.value = maskPhone(input.value);
        else if (kind === "matricula") input.value = maskMatricula(input.value);
      });
    });
  }

  // ========================================================================
  // Feedback Acessível & Validação de Campos
  // ========================================================================
  function showFeedback(el, type, message) {
    if (!el) return;
    if (!message) {
      el.className = "d-none";
      el.innerHTML = "";
      return;
    }
    var map = {
      success: "alert alert-success",
      danger: "alert alert-danger",
      warning: "alert alert-warning",
      info: "alert alert-info"
    };
    el.className = (map[type] || "alert alert-info") + " mb-3";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    el.textContent = message;
  }

  function clearFieldErrors(form) {
    if (!form) return;
    form.querySelectorAll(".is-invalid").forEach(function (el) {
      el.classList.remove("is-invalid");
      el.removeAttribute("aria-invalid");
    });
    form.querySelectorAll(".js-field-error").forEach(function (el) {
      el.remove();
    });
  }

  function applyFieldErrors(form, errors, fieldMap) {
    clearFieldErrors(form);
    var firstInvalid = null;
    var messages = [];

    Object.keys(errors || {}).forEach(function (key) {
      var msg = errors[key];
      messages.push(msg);
      var selector = (fieldMap && fieldMap[key]) || '[name="' + key + '"]';
      var field = form.querySelector(selector);
      if (field) {
        field.classList.add("is-invalid");
        field.setAttribute("aria-invalid", "true");
        var fb = document.createElement("div");
        fb.className = "invalid-feedback d-block js-field-error";
        fb.textContent = msg;
        if (field.parentElement) {
          field.parentElement.appendChild(fb);
        }
        if (!firstInvalid && typeof field.focus === "function") {
          firstInvalid = field;
        }
      }
    });

    if (firstInvalid) {
      firstInvalid.focus();
    }
    return messages;
  }

  // ========================================================================
  // Sessão na Navbar (todas as páginas)
  // ========================================================================
  function initNavbarSession() {
    var navActions = document.querySelector(".nav-actions");
    if (!navActions || !App.storage) return;

    var session = App.storage.getSession();
    if (!session) return;

    var badge = document.createElement("div");
    badge.className = "session-pill d-inline-flex align-items-center gap-2";
    badge.innerHTML =
      '<span class="small fw-semibold text-truncate" style="max-width: 170px;" title="' +
      escapeHtml(session.nome) +
      ' (' +
      escapeHtml(session.perfil) +
      ')">' +
      escapeHtml(session.login) +
      ' <span class="badge text-bg-success text-uppercase" style="font-size: 0.65rem;">' +
      escapeHtml(session.perfil) +
      "</span></span>" +
      '<button type="button" class="btn btn-sm btn-outline-secondary py-0 px-2" id="btn-logout-session">Sair</button>';

    navActions.innerHTML = "";
    navActions.appendChild(badge);

    var logoutBtn = badge.querySelector("#btn-logout-session");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", function () {
        App.storage.clearSession();
        global.location.reload();
      });
    }
  }

  // ========================================================================
  // Modal Compartilhado de Confirmação por Senha (RN08)
  // ========================================================================
  function ensureRN08Modal() {
    var existing = document.getElementById("modalConfirmarRN08");
    if (existing) return existing;

    var wrapper = document.createElement("div");
    wrapper.innerHTML =
      '<div class="modal fade" id="modalConfirmarRN08" tabindex="-1" aria-labelledby="modalRN08Title" aria-hidden="true">' +
      '  <div class="modal-dialog modal-dialog-centered">' +
      '    <div class="modal-content">' +
      '      <div class="modal-header">' +
      '        <h2 class="modal-title h5 fw-bold" id="modalRN08Title">Confirmação de Segurança (RN08)</h2>' +
      '        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Fechar"></button>' +
      "      </div>" +
      '      <form id="formConfirmarRN08" novalidate>' +
      '        <div class="modal-body">' +
      '          <p class="mb-3" id="modalRN08Desc"></p>' +
      '          <div id="modalRN08Feedback" class="d-none" role="status" aria-live="polite"></div>' +
      '          <div id="modalRN08LoginWarn" class="alert alert-warning d-none mb-0">' +
      "            Para inativar ou excluir registros é necessário estar autenticado (RN08)." +
      '            <div class="mt-2"><a href="../TelaLogin/main.html" class="btn btn-sm btn-brand">Ir para Login</a></div>' +
      "          </div>" +
      '          <div id="modalRN08PwdGroup">' +
      '            <label for="rn08-senha" class="form-label">Confirme sua senha (<span id="modalRN08User"></span>) <span class="required-mark">*</span></label>' +
      '            <input type="password" class="form-control" id="rn08-senha" autocomplete="current-password" placeholder="Digite a senha do usuário logado" required>' +
      "          </div>" +
      "        </div>" +
      '        <div class="modal-footer">' +
      '          <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancelar</button>' +
      '          <button type="submit" class="btn btn-danger" id="modalRN08ConfirmBtn">Confirmar</button>' +
      "        </div>" +
      "      </form>" +
      "    </div>" +
      "  </div>" +
      "</div>";

    document.body.appendChild(wrapper.firstElementChild);
    return document.getElementById("modalConfirmarRN08");
  }

  function openRN08Confirm(options) {
    var modalEl = ensureRN08Modal();
    var form = modalEl.querySelector("#formConfirmarRN08");
    var descEl = modalEl.querySelector("#modalRN08Desc");
    var feedbackEl = modalEl.querySelector("#modalRN08Feedback");
    var warnEl = modalEl.querySelector("#modalRN08LoginWarn");
    var pwdGroup = modalEl.querySelector("#modalRN08PwdGroup");
    var userSpan = modalEl.querySelector("#modalRN08User");
    var pwdInput = modalEl.querySelector("#rn08-senha");
    var confirmBtn = modalEl.querySelector("#modalRN08ConfirmBtn");

    showFeedback(feedbackEl, "", "");
    pwdInput.value = "";
    descEl.textContent = options.description || "Confirme a operação.";

    var session = App.storage.getSession();
    if (!session) {
      warnEl.classList.remove("d-none");
      pwdGroup.classList.add("d-none");
      confirmBtn.classList.add("d-none");
    } else {
      warnEl.classList.add("d-none");
      pwdGroup.classList.remove("d-none");
      confirmBtn.classList.remove("d-none");
      userSpan.textContent = session.login;
      confirmBtn.textContent = options.confirmLabel || "Confirmar";
    }

    var bsModal = global.bootstrap && global.bootstrap.Modal
      ? global.bootstrap.Modal.getOrCreateInstance(modalEl)
      : null;

    form.onsubmit = function (ev) {
      ev.preventDefault();
      var res = options.onConfirm(pwdInput.value);
      if (!res.ok) {
        showFeedback(feedbackEl, "danger", res.error);
        pwdInput.focus();
        return;
      }
      if (bsModal) bsModal.hide();
      if (typeof options.onSuccess === "function") {
        options.onSuccess(res);
      }
    };

    if (bsModal) {
      bsModal.show();
      modalEl.addEventListener(
        "shown.bs.modal",
        function () {
          if (session) pwdInput.focus();
        },
        { once: true }
      );
    }
  }

  // ========================================================================
  // TelaLogin (RN01 + RF01)
  // ========================================================================
  function initLoginPage() {
    var form = document.getElementById("form-login");
    var feedback = document.getElementById("login-feedback");
    var userInput = document.getElementById("login-usuario");
    var pwdInput = document.getElementById("login-senha");
    var firstAccessBox = document.getElementById("rn01-first-access");
    var formChangePwd = document.getElementById("form-rn01-senha");
    var changeFeedback = document.getElementById("rn01-feedback");
    var pendingAccount = null;

    // Botões de preenchimento rápido das contas demo
    document.querySelectorAll("[data-demo-login]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        userInput.value = btn.getAttribute("data-demo-login") || "";
        pwdInput.value = btn.getAttribute("data-demo-pass") || "";
        showFeedback(feedback, "info", "Credenciais de demonstração preenchidas. Clique em Entrar.");
        userInput.focus();
      });
    });

    if (form) {
      form.addEventListener("submit", function (ev) {
        ev.preventDefault();
        clearFieldErrors(form);

        var idVal = userInput.value.trim();
        var pwVal = pwdInput.value;
        if (!idVal || !pwVal) {
          applyFieldErrors(form, {
            usuario: !idVal ? "Informe seu usuário ou e-mail." : undefined,
            senha: !pwVal ? "Informe sua senha." : undefined
          });
          showFeedback(feedback, "danger", "Preencha usuário e senha para continuar.");
          return;
        }

        var result = App.rules.authenticate(idVal, pwVal);
        if (!result.ok) {
          showFeedback(feedback, "danger", result.error);
          return;
        }

        if (result.requiresPasswordChange) {
          pendingAccount = {
            entity: result.session.entity,
            id: result.session.id,
            nome: result.session.nome,
            currentPassword: pwVal
          };
          showFeedback(
            feedback,
            "warning",
            "Primeiro acesso identificado para " +
              result.session.nome +
              " (RN01): defina uma nova senha abaixo para concluir o login."
          );
          if (firstAccessBox) {
            firstAccessBox.classList.remove("d-none");
            var newPwdEl = document.getElementById("rn01-nova-senha");
            if (newPwdEl) newPwdEl.focus();
          }
          return;
        }

        showFeedback(
          feedback,
          "success",
          "Bem-vindo(a), " + result.session.nome + "! Redirecionando para a Central de Cadastros..."
        );
        setTimeout(function () {
          global.location.href = "../TelaRegisterGeral/index.html";
        }, 700);
      });
    }

    if (formChangePwd) {
      formChangePwd.addEventListener("submit", function (ev) {
        ev.preventDefault();
        if (!pendingAccount) return;
        var nova = document.getElementById("rn01-nova-senha").value;
        var conf = document.getElementById("rn01-confirma-senha").value;
        var res = App.rules.changePassword(
          pendingAccount.entity,
          pendingAccount.id,
          pendingAccount.currentPassword,
          nova,
          conf
        );
        if (!res.ok) {
          showFeedback(changeFeedback, "danger", res.error);
          return;
        }
        showFeedback(changeFeedback, "success", res.message + " Redirecionando...");
        setTimeout(function () {
          global.location.href = "../TelaRegisterGeral/index.html";
        }, 900);
      });
    }

    // Modal Esqueci a senha (RF01)
    var recoverForm = document.getElementById("form-recuperar-senha");
    var recoverFeedback = document.getElementById("recuperacao-feedback");
    if (recoverForm) {
      recoverForm.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var emailInput = document.getElementById("recuperacao-email");
        var res = App.rules.recoverPassword(emailInput.value);
        if (!res.ok) {
          showFeedback(recoverFeedback, "danger", res.error);
          return;
        }
        showFeedback(recoverFeedback, "success", res.message);
      });
    }
  }

  // ========================================================================
  // TelaRegisterGeral — Contadores e Reset de Seed
  // ========================================================================
  function initRegisterGeralPage() {
    function refreshCounts() {
      var map = [
        ["count-prefeituras", "prefeituras"],
        ["count-escolas", "escolas"],
        ["count-professores", "professores"],
        ["count-alunos", "alunos"]
      ];
      map.forEach(function (pair) {
        var el = document.getElementById(pair[0]);
        if (el) {
          var total = App.storage.list(pair[1], { includeInactive: true }).length;
          var ativos = App.storage.list(pair[1], { includeInactive: false }).length;
          el.textContent = ativos + " ativo(s) / " + total + " total";
        }
      });
    }

    refreshCounts();

    var resetBtn = document.getElementById("btn-reset-demo");
    var feedback = document.getElementById("geral-feedback");
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        App.storage.reset();
        refreshCounts();
        showFeedback(
          feedback,
          "success",
          "Base local restaurada com os dados iniciais de demonstração (Prefeituras, Escolas, Professores, Alunos e Dificuldades)."
        );
      });
    }
  }

  // ========================================================================
  // TelaRegisterPrefeitura (RF02/RF03, RN01, RN04, RN05, RN06, RN07, RN08)
  // ========================================================================
  function initPrefeituraPage() {
    var form = document.getElementById("form-prefeitura");
    var feedback = document.getElementById("pref-feedback");
    var tbody = document.getElementById("tbody-prefeituras");
    var submitBtn = document.getElementById("btn-pref-submit");
    var cancelBtn = document.getElementById("btn-pref-cancelar");
    var modeBanner = document.getElementById("pref-edit-banner");
    var pwdCol = document.getElementById("pref-senha-wrapper");
    var editingId = null;

    var fieldMap = {
      nome: "#pref-nome",
      cnpj: "#pref-cnpj",
      login: "#pref-login",
      senha: "#pref-senha",
      funcionarioResponsavel: "#pref-responsavel",
      email: "#pref-email",
      telefone: "#pref-telefone",
      endereco: "#pref-endereco",
      cidade: "#pref-cidade",
      estado: "#pref-estado",
      cep: "#pref-cep"
    };

    function setEditMode(record) {
      editingId = record ? record.id : null;
      clearFieldErrors(form);
      var cnpjEl = document.getElementById("pref-cnpj");
      var loginEl = document.getElementById("pref-login");
      var senhaEl = document.getElementById("pref-senha");

      if (record) {
        document.getElementById("pref-nome").value = record.nome || "";
        cnpjEl.value = record.cnpj || "";
        loginEl.value = record.login || "";
        document.getElementById("pref-responsavel").value = record.funcionarioResponsavel || "";
        document.getElementById("pref-email").value = record.email || "";
        document.getElementById("pref-telefone").value = record.telefone || "";
        document.getElementById("pref-endereco").value = record.endereco || "";
        document.getElementById("pref-cidade").value = record.cidade || "";
        document.getElementById("pref-estado").value = record.estado || "";
        document.getElementById("pref-cep").value = record.cep || "";

        // RN05 — Bloquear CNPJ e Login na edição
        cnpjEl.setAttribute("readonly", "readonly");
        cnpjEl.setAttribute("disabled", "disabled");
        loginEl.setAttribute("readonly", "readonly");
        loginEl.setAttribute("disabled", "disabled");
        if (pwdCol) pwdCol.classList.add("d-none");
        if (senhaEl) senhaEl.required = false;

        submitBtn.textContent = "Salvar Alterações";
        cancelBtn.classList.remove("d-none");
        if (modeBanner) {
          modeBanner.classList.remove("d-none");
          modeBanner.textContent =
            "Editando " + record.nome + " (" + record.inscricao + ") — CNPJ e Login são imutáveis (RN05).";
        }
        document.getElementById("pref-nome").focus();
      } else {
        form.reset();
        cnpjEl.removeAttribute("readonly");
        cnpjEl.removeAttribute("disabled");
        loginEl.removeAttribute("readonly");
        loginEl.removeAttribute("disabled");
        if (pwdCol) pwdCol.classList.remove("d-none");
        if (senhaEl) senhaEl.required = true;

        submitBtn.textContent = "Cadastrar Prefeitura";
        cancelBtn.classList.add("d-none");
        if (modeBanner) modeBanner.classList.add("d-none");
      }
    }

    function renderTable() {
      var items = App.rules.listSorted("prefeituras", { includeInactive: true });
      if (!tbody) return;
      if (items.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-3">Nenhuma prefeitura cadastrada.</td></tr>';
        return;
      }

      tbody.innerHTML = items
        .map(function (p) {
          var statusBadge = p.ativo !== false
            ? '<span class="badge text-bg-success">Ativa</span>'
            : '<span class="badge text-bg-secondary">Inativa</span>';
          var rn01Badge = p.mustChangePassword
            ? ' <span class="badge text-bg-warning text-dark">1º acesso (RN01)</span>'
            : "";
          var toggleLabel = p.ativo !== false ? "Inativar" : "Reativar";
          return (
            "<tr>" +
            '<td class="fw-semibold">' + escapeHtml(p.nome) + '<div class="small text-muted">' + escapeHtml(p.inscricao) + " · login: " + escapeHtml(p.login) + "</div></td>" +
            "<td>" + escapeHtml(p.cnpj) + "</td>" +
            "<td>" + escapeHtml(p.cidade) + "/" + escapeHtml(p.estado) + "</td>" +
            "<td>" + escapeHtml(p.funcionarioResponsavel) + "</td>" +
            "<td>" + statusBadge + rn01Badge + "</td>" +
            '<td class="text-nowrap">' +
            '  <button type="button" class="btn btn-sm btn-outline-brand me-1 js-edit" data-id="' + escapeHtml(p.id) + '">Editar</button>' +
            '  <button type="button" class="btn btn-sm btn-outline-warning me-1 js-toggle" data-id="' + escapeHtml(p.id) + '">' + toggleLabel + "</button>" +
            '  <button type="button" class="btn btn-sm btn-outline-danger js-delete" data-id="' + escapeHtml(p.id) + '">Excluir</button>' +
            "</td>" +
            "</tr>"
          );
        })
        .join("");

      tbody.querySelectorAll(".js-edit").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var rec = App.storage.getById("prefeituras", btn.getAttribute("data-id"));
          if (rec) setEditMode(rec);
        });
      });

      tbody.querySelectorAll(".js-toggle").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var rec = App.storage.getById("prefeituras", btn.getAttribute("data-id"));
          if (!rec) return;
          var nextActive = rec.ativo === false;
          if (nextActive) {
            var res = App.rules.toggleStatusWithAuth("prefeituras", rec.id, true, "");
            showFeedback(feedback, res.ok ? "success" : "danger", res.ok ? res.message : res.error);
            renderTable();
            return;
          }
          openRN08Confirm({
            description: 'Deseja inativar a prefeitura "' + rec.nome + '"?',
            confirmLabel: "Confirmar Inativação",
            onConfirm: function (pwd) {
              return App.rules.toggleStatusWithAuth("prefeituras", rec.id, false, pwd);
            },
            onSuccess: function (res) {
              showFeedback(feedback, "success", res.message);
              if (editingId === rec.id) setEditMode(null);
              renderTable();
            }
          });
        });
      });

      tbody.querySelectorAll(".js-delete").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var rec = App.storage.getById("prefeituras", btn.getAttribute("data-id"));
          if (!rec) return;
          openRN08Confirm({
            description: 'Excluir permanentemente a prefeitura "' + rec.nome + '"?',
            confirmLabel: "Excluir Prefeitura",
            onConfirm: function (pwd) {
              return App.rules.removeWithAuth("prefeituras", rec.id, pwd);
            },
            onSuccess: function (res) {
              showFeedback(feedback, "success", res.message);
              if (editingId === rec.id) setEditMode(null);
              renderTable();
            }
          });
        });
      });
    }

    if (cancelBtn) {
      cancelBtn.addEventListener("click", function () {
        setEditMode(null);
        showFeedback(feedback, "info", "Edição cancelada.");
      });
    }

    if (form) {
      form.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var payload = {
          nome: document.getElementById("pref-nome").value,
          cnpj: document.getElementById("pref-cnpj").value,
          login: document.getElementById("pref-login").value,
          senha: document.getElementById("pref-senha").value,
          funcionarioResponsavel: document.getElementById("pref-responsavel").value,
          email: document.getElementById("pref-email").value,
          telefone: document.getElementById("pref-telefone").value,
          endereco: document.getElementById("pref-endereco").value,
          cidade: document.getElementById("pref-cidade").value,
          estado: document.getElementById("pref-estado").value,
          cep: document.getElementById("pref-cep").value
        };

        var res = App.rules.savePrefeitura(payload, editingId);
        if (!res.ok) {
          var msgs = applyFieldErrors(form, res.errors, fieldMap);
          showFeedback(feedback, "danger", msgs[0] || "Revise os campos destacados.");
          return;
        }
        clearFieldErrors(form);
        showFeedback(feedback, "success", res.message);
        setEditMode(null);
        renderTable();
      });
    }

    renderTable();
  }

  // ========================================================================
  // TelaRegisterEscola (RF04/RF05, RN02, RN04, RN05, RN06, RN07, RN08)
  // ========================================================================
  function initEscolaPage() {
    var form = document.getElementById("form-escola");
    var feedback = document.getElementById("escola-feedback");
    var prefSelect = document.getElementById("escola-prefeitura");
    var tbody = document.getElementById("tbody-escolas");
    var submitBtn = document.getElementById("btn-escola-submit");
    var cancelBtn = document.getElementById("btn-escola-cancelar");
    var modeBanner = document.getElementById("escola-edit-banner");
    var pwdCol = document.getElementById("escola-senha-wrapper");
    var editingId = null;

    var fieldMap = {
      nome: "#escola-nome",
      cnpj: "#escola-cnpj",
      login: "#escola-login",
      senha: "#escola-senha",
      prefeituraId: "#escola-prefeitura",
      funcionarioResponsavel: "#escola-responsavel",
      email: "#escola-email",
      telefone: "#escola-telefone",
      endereco: "#escola-endereco",
      cidade: "#escola-cidade",
      cep: "#escola-cep"
    };

    function populatePrefeituras(selectedId) {
      if (!prefSelect) return;
      var prefs = App.rules.listSorted("prefeituras", { includeInactive: false });
      var html = '<option value=""' + (!selectedId ? " selected" : "") + " disabled>Selecione a prefeitura cadastrada</option>";
      prefs.forEach(function (p) {
        var sel = selectedId === p.id ? " selected" : "";
        html += '<option value="' + escapeHtml(p.id) + '"' + sel + ">" + escapeHtml(p.nome) + " (" + escapeHtml(p.cidade) + "/" + escapeHtml(p.estado) + ")</option>";
      });
      prefSelect.innerHTML = html;
      if (prefs.length === 0) {
        showFeedback(
          feedback,
          "warning",
          "Nenhuma prefeitura ativa encontrada. Cadastre uma Prefeitura primeiro para vincular escolas (RN02)."
        );
      }
    }

    function setEditMode(record) {
      editingId = record ? record.id : null;
      clearFieldErrors(form);
      var cnpjEl = document.getElementById("escola-cnpj");
      var loginEl = document.getElementById("escola-login");
      var senhaEl = document.getElementById("escola-senha");

      if (record) {
        populatePrefeituras(record.prefeituraId);
        document.getElementById("escola-nome").value = record.nome || "";
        cnpjEl.value = record.cnpj || "";
        loginEl.value = record.login || "";
        document.getElementById("escola-responsavel").value = record.funcionarioResponsavel || "";
        document.getElementById("escola-email").value = record.email || "";
        document.getElementById("escola-telefone").value = record.telefone || "";
        document.getElementById("escola-endereco").value = record.endereco || "";
        document.getElementById("escola-cidade").value = record.cidade || "";
        document.getElementById("escola-cep").value = record.cep || "";

        // RN05 — CNPJ e login imutáveis
        cnpjEl.setAttribute("readonly", "readonly");
        cnpjEl.setAttribute("disabled", "disabled");
        loginEl.setAttribute("readonly", "readonly");
        loginEl.setAttribute("disabled", "disabled");
        if (pwdCol) pwdCol.classList.add("d-none");
        if (senhaEl) senhaEl.required = false;

        submitBtn.textContent = "Salvar Alterações";
        cancelBtn.classList.remove("d-none");
        if (modeBanner) {
          modeBanner.classList.remove("d-none");
          modeBanner.textContent =
            "Editando " + record.nome + " (" + record.inscricao + ") — CNPJ e Login são imutáveis (RN05).";
        }
        document.getElementById("escola-nome").focus();
      } else {
        form.reset();
        populatePrefeituras("");
        cnpjEl.removeAttribute("readonly");
        cnpjEl.removeAttribute("disabled");
        loginEl.removeAttribute("readonly");
        loginEl.removeAttribute("disabled");
        if (pwdCol) pwdCol.classList.remove("d-none");
        if (senhaEl) senhaEl.required = true;

        submitBtn.textContent = "Cadastrar Escola";
        cancelBtn.classList.add("d-none");
        if (modeBanner) modeBanner.classList.add("d-none");
      }
    }

    function renderTable() {
      var items = App.rules.listSorted("escolas", { includeInactive: true });
      if (!tbody) return;
      if (items.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-3">Nenhuma escola cadastrada.</td></tr>';
        return;
      }

      tbody.innerHTML = items
        .map(function (e) {
          var pref = App.storage.getById("prefeituras", e.prefeituraId);
          var prefName = pref ? pref.nome : "Prefeitura removida";
          var statusBadge = e.ativo !== false
            ? '<span class="badge text-bg-success">Ativa</span>'
            : '<span class="badge text-bg-secondary">Inativa</span>';
          var toggleLabel = e.ativo !== false ? "Inativar" : "Reativar";
          return (
            "<tr>" +
            '<td class="fw-semibold">' + escapeHtml(e.nome) + '<div class="small text-muted">' + escapeHtml(e.inscricao) + " · login: " + escapeHtml(e.login) + "</div></td>" +
            "<td>" + escapeHtml(e.cnpj) + "</td>" +
            "<td>" + escapeHtml(prefName) + "</td>" +
            "<td>" + escapeHtml(e.funcionarioResponsavel) + "</td>" +
            "<td>" + statusBadge + "</td>" +
            '<td class="text-nowrap">' +
            '  <button type="button" class="btn btn-sm btn-outline-brand me-1 js-edit" data-id="' + escapeHtml(e.id) + '">Editar</button>' +
            '  <button type="button" class="btn btn-sm btn-outline-warning me-1 js-toggle" data-id="' + escapeHtml(e.id) + '">' + toggleLabel + "</button>" +
            '  <button type="button" class="btn btn-sm btn-outline-danger js-delete" data-id="' + escapeHtml(e.id) + '">Excluir</button>' +
            "</td>" +
            "</tr>"
          );
        })
        .join("");

      tbody.querySelectorAll(".js-edit").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var rec = App.storage.getById("escolas", btn.getAttribute("data-id"));
          if (rec) setEditMode(rec);
        });
      });

      tbody.querySelectorAll(".js-toggle").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var rec = App.storage.getById("escolas", btn.getAttribute("data-id"));
          if (!rec) return;
          var nextActive = rec.ativo === false;
          if (nextActive) {
            var res = App.rules.toggleStatusWithAuth("escolas", rec.id, true, "");
            showFeedback(feedback, res.ok ? "success" : "danger", res.ok ? res.message : res.error);
            renderTable();
            return;
          }
          openRN08Confirm({
            description: 'Deseja inativar a escola "' + rec.nome + '"?',
            confirmLabel: "Confirmar Inativação",
            onConfirm: function (pwd) {
              return App.rules.toggleStatusWithAuth("escolas", rec.id, false, pwd);
            },
            onSuccess: function (res) {
              showFeedback(feedback, "success", res.message);
              if (editingId === rec.id) setEditMode(null);
              renderTable();
            }
          });
        });
      });

      tbody.querySelectorAll(".js-delete").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var rec = App.storage.getById("escolas", btn.getAttribute("data-id"));
          if (!rec) return;
          openRN08Confirm({
            description: 'Excluir permanentemente a escola "' + rec.nome + '"?',
            confirmLabel: "Excluir Escola",
            onConfirm: function (pwd) {
              return App.rules.removeWithAuth("escolas", rec.id, pwd);
            },
            onSuccess: function (res) {
              showFeedback(feedback, "success", res.message);
              if (editingId === rec.id) setEditMode(null);
              renderTable();
            }
          });
        });
      });
    }

    if (cancelBtn) {
      cancelBtn.addEventListener("click", function () {
        setEditMode(null);
        showFeedback(feedback, "info", "Edição cancelada.");
      });
    }

    if (form) {
      form.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var payload = {
          nome: document.getElementById("escola-nome").value,
          cnpj: document.getElementById("escola-cnpj").value,
          login: document.getElementById("escola-login").value,
          senha: document.getElementById("escola-senha").value,
          prefeituraId: prefSelect.value,
          funcionarioResponsavel: document.getElementById("escola-responsavel").value,
          email: document.getElementById("escola-email").value,
          telefone: document.getElementById("escola-telefone").value,
          endereco: document.getElementById("escola-endereco").value,
          cidade: document.getElementById("escola-cidade").value,
          cep: document.getElementById("escola-cep").value
        };

        var res = App.rules.saveEscola(payload, editingId);
        if (!res.ok) {
          var msgs = applyFieldErrors(form, res.errors, fieldMap);
          showFeedback(feedback, "danger", msgs[0] || "Revise os campos destacados.");
          return;
        }
        clearFieldErrors(form);
        showFeedback(feedback, "success", res.message);
        setEditMode(null);
        renderTable();
      });
    }

    populatePrefeituras("");
    renderTable();
  }

  // ========================================================================
  // TelaRegisterProfessor (RF06/RF07, RN03 N:N, RN04, RN05, RN06, RN07, RN08)
  // ========================================================================
  function initProfessorPage() {
    var form = document.getElementById("form-professor");
    var feedback = document.getElementById("prof-feedback");
    var escolasBox = document.getElementById("prof-escolas-list");
    var tbody = document.getElementById("tbody-professores");
    var submitBtn = document.getElementById("btn-prof-submit");
    var cancelBtn = document.getElementById("btn-prof-cancelar");
    var modeBanner = document.getElementById("prof-edit-banner");
    var editingId = null;

    var fieldMap = {
      nome: "#prof-nome",
      matricula: "#prof-matricula",
      serieLeciona: "#prof-serie",
      escolaIds: "#prof-escolas-list",
      email: "#prof-email",
      telefone: "#prof-telefone",
      endereco: "#prof-endereco",
      cidade: "#prof-cidade",
      estado: "#prof-estado"
    };

    function renderEscolasCheckboxes(selectedIds) {
      if (!escolasBox) return;
      var escolas = App.rules.listSorted("escolas", { includeInactive: false });
      var sel = Array.isArray(selectedIds) ? selectedIds : [];
      if (escolas.length === 0) {
        escolasBox.innerHTML =
          '<p class="small text-danger mb-0">Nenhuma escola ativa cadastrada. Cadastre uma escola antes de vincular professores.</p>';
        return;
      }

      escolasBox.innerHTML = escolas
        .map(function (esc) {
          var checked = sel.indexOf(esc.id) !== -1 ? " checked" : "";
          var pref = App.storage.getById("prefeituras", esc.prefeituraId);
          var prefLabel = pref ? " — " + pref.cidade + "/" + pref.estado : "";
          var cid = "prof-esc-" + esc.id;
          return (
            '<div class="form-check">' +
            '  <input class="form-check-input js-prof-escola" type="checkbox" value="' + escapeHtml(esc.id) + '" id="' + escapeHtml(cid) + '"' + checked + ">" +
            '  <label class="form-check-label small" for="' + escapeHtml(cid) + '">' + escapeHtml(esc.nome) + '<span class="text-muted">' + escapeHtml(prefLabel) + "</span></label>" +
            "</div>"
          );
        })
        .join("");
    }

    function getSelectedEscolaIds() {
      var ids = [];
      document.querySelectorAll(".js-prof-escola:checked").forEach(function (cb) {
        ids.push(cb.value);
      });
      return ids;
    }

    function setEditMode(record) {
      editingId = record ? record.id : null;
      clearFieldErrors(form);
      var nomeEl = document.getElementById("prof-nome");
      var matEl = document.getElementById("prof-matricula");

      if (record) {
        nomeEl.value = record.nome || "";
        matEl.value = record.matricula || "";
        document.getElementById("prof-serie").value = record.serieLeciona || "";
        document.getElementById("prof-email").value = record.email || "";
        document.getElementById("prof-telefone").value = record.telefone || "";
        document.getElementById("prof-endereco").value = record.endereco || "";
        document.getElementById("prof-cidade").value = record.cidade || "";
        document.getElementById("prof-estado").value = record.estado || "";
        renderEscolasCheckboxes(record.escolaIds || []);

        // RN05 — Nome e Matrícula imutáveis
        nomeEl.setAttribute("readonly", "readonly");
        nomeEl.setAttribute("disabled", "disabled");
        matEl.setAttribute("readonly", "readonly");
        matEl.setAttribute("disabled", "disabled");

        submitBtn.textContent = "Salvar Alterações";
        cancelBtn.classList.remove("d-none");
        if (modeBanner) {
          modeBanner.classList.remove("d-none");
          modeBanner.textContent =
            "Editando " + record.nome + " (" + record.inscricao + ") — Nome e Matrícula são imutáveis (RN05).";
        }
        document.getElementById("prof-serie").focus();
      } else {
        form.reset();
        nomeEl.removeAttribute("readonly");
        nomeEl.removeAttribute("disabled");
        matEl.removeAttribute("readonly");
        matEl.removeAttribute("disabled");
        renderEscolasCheckboxes([]);

        submitBtn.textContent = "Cadastrar Professor";
        cancelBtn.classList.add("d-none");
        if (modeBanner) modeBanner.classList.add("d-none");
      }
    }

    function renderTable() {
      var items = App.rules.listSorted("professores", { includeInactive: true });
      if (!tbody) return;
      if (items.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-3">Nenhum professor cadastrado.</td></tr>';
        return;
      }

      tbody.innerHTML = items
        .map(function (p) {
          var schoolBadges = (p.escolaIds || [])
            .map(function (eid) {
              var esc = App.storage.getById("escolas", eid);
              return '<span class="badge text-bg-light border text-dark me-1 mb-1">' + escapeHtml(esc ? esc.nome : eid) + "</span>";
            })
            .join("");
          var statusBadge = p.ativo !== false
            ? '<span class="badge text-bg-success">Ativo</span>'
            : '<span class="badge text-bg-secondary">Inativo</span>';
          var toggleLabel = p.ativo !== false ? "Inativar" : "Reativar";
          return (
            "<tr>" +
            '<td class="fw-semibold">' + escapeHtml(p.nome) + '<div class="small text-muted">' + escapeHtml(p.inscricao) + "</div></td>" +
            "<td><code>" + escapeHtml(p.matricula) + "</code></td>" +
            "<td>" + escapeHtml(p.serieLeciona) + "</td>" +
            "<td>" + (schoolBadges || '<span class="text-muted small">—</span>') + "</td>" +
            "<td>" + statusBadge + "</td>" +
            '<td class="text-nowrap">' +
            '  <button type="button" class="btn btn-sm btn-outline-brand me-1 js-edit" data-id="' + escapeHtml(p.id) + '">Editar</button>' +
            '  <button type="button" class="btn btn-sm btn-outline-warning me-1 js-toggle" data-id="' + escapeHtml(p.id) + '">' + toggleLabel + "</button>" +
            '  <button type="button" class="btn btn-sm btn-outline-danger js-delete" data-id="' + escapeHtml(p.id) + '">Excluir</button>' +
            "</td>" +
            "</tr>"
          );
        })
        .join("");

      tbody.querySelectorAll(".js-edit").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var rec = App.storage.getById("professores", btn.getAttribute("data-id"));
          if (rec) setEditMode(rec);
        });
      });

      tbody.querySelectorAll(".js-toggle").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var rec = App.storage.getById("professores", btn.getAttribute("data-id"));
          if (!rec) return;
          var nextActive = rec.ativo === false;
          if (nextActive) {
            var res = App.rules.toggleStatusWithAuth("professores", rec.id, true, "");
            showFeedback(feedback, res.ok ? "success" : "danger", res.ok ? res.message : res.error);
            renderTable();
            return;
          }
          openRN08Confirm({
            description: 'Deseja inativar o professor "' + rec.nome + '"?',
            confirmLabel: "Confirmar Inativação",
            onConfirm: function (pwd) {
              return App.rules.toggleStatusWithAuth("professores", rec.id, false, pwd);
            },
            onSuccess: function (res) {
              showFeedback(feedback, "success", res.message);
              if (editingId === rec.id) setEditMode(null);
              renderTable();
            }
          });
        });
      });

      tbody.querySelectorAll(".js-delete").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var rec = App.storage.getById("professores", btn.getAttribute("data-id"));
          if (!rec) return;
          openRN08Confirm({
            description: 'Excluir permanentemente o professor "' + rec.nome + '"?',
            confirmLabel: "Excluir Professor",
            onConfirm: function (pwd) {
              return App.rules.removeWithAuth("professores", rec.id, pwd);
            },
            onSuccess: function (res) {
              showFeedback(feedback, "success", res.message);
              if (editingId === rec.id) setEditMode(null);
              renderTable();
            }
          });
        });
      });
    }

    if (cancelBtn) {
      cancelBtn.addEventListener("click", function () {
        setEditMode(null);
        showFeedback(feedback, "info", "Edição cancelada.");
      });
    }

    if (form) {
      form.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var payload = {
          nome: document.getElementById("prof-nome").value,
          matricula: document.getElementById("prof-matricula").value,
          serieLeciona: document.getElementById("prof-serie").value,
          escolaIds: getSelectedEscolaIds(),
          email: document.getElementById("prof-email").value,
          telefone: document.getElementById("prof-telefone").value,
          endereco: document.getElementById("prof-endereco").value,
          cidade: document.getElementById("prof-cidade").value,
          estado: document.getElementById("prof-estado").value
        };

        var res = App.rules.saveProfessor(payload, editingId);
        if (!res.ok) {
          var msgs = applyFieldErrors(form, res.errors, fieldMap);
          showFeedback(feedback, "danger", msgs[0] || "Revise os campos destacados.");
          return;
        }
        clearFieldErrors(form);
        showFeedback(feedback, "success", res.message);
        setEditMode(null);
        renderTable();
      });
    }

    renderEscolasCheckboxes([]);
    renderTable();
  }

  // ========================================================================
  // TelaRegisterAluno (RF08/RF09, RN04, RN05, RN06, RN07, RN08)
  // ========================================================================
  function initAlunoPage() {
    var form = document.getElementById("form-aluno");
    var feedback = document.getElementById("aluno-feedback");
    var prefSelect = document.getElementById("aluno-prefeitura");
    var escolaSelect = document.getElementById("aluno-escola");
    var profSelect = document.getElementById("aluno-professor");
    var difBox = document.getElementById("aluno-dificuldades-list");
    var tbody = document.getElementById("tbody-alunos");
    var submitBtn = document.getElementById("btn-aluno-submit");
    var cancelBtn = document.getElementById("btn-aluno-cancelar");
    var modeBanner = document.getElementById("aluno-edit-banner");
    var editingId = null;

    var fieldMap = {
      nome: "#aluno-nome",
      matricula: "#aluno-matricula",
      dataNascimento: "#aluno-nascimento",
      sexo: "#aluno-sexo",
      serie: "#aluno-serie",
      responsavel: "#aluno-responsavel",
      telefone: "#aluno-telefone",
      emailResponsavel: "#aluno-email-responsavel",
      professorId: "#aluno-professor",
      escolaId: "#aluno-escola",
      endereco: "#aluno-endereco",
      cidade: "#aluno-cidade",
      estado: "#aluno-estado",
      dificuldades: "#aluno-dificuldades-list"
    };

    function populateSelects(prefId, escId, profId) {
      var prefs = App.rules.listSorted("prefeituras", { includeInactive: false });
      prefSelect.innerHTML =
        '<option value="">Todas as prefeituras ativas</option>' +
        prefs
          .map(function (p) {
            return '<option value="' + escapeHtml(p.id) + '"' + (p.id === prefId ? " selected" : "") + ">" + escapeHtml(p.nome) + "</option>";
          })
          .join("");

      var escolas = App.rules.listSorted("escolas", { includeInactive: false });
      if (prefId) {
        escolas = escolas.filter(function (e) {
          return e.prefeituraId === prefId;
        });
      }
      escolaSelect.innerHTML =
        '<option value=""' + (!escId ? " selected" : "") + " disabled>Selecione a escola</option>" +
        escolas
          .map(function (e) {
            return '<option value="' + escapeHtml(e.id) + '"' + (e.id === escId ? " selected" : "") + ">" + escapeHtml(e.nome) + "</option>";
          })
          .join("");

      var profs = App.rules.listSorted("professores", { includeInactive: false });
      if (escId) {
        var filtered = profs.filter(function (pr) {
          return Array.isArray(pr.escolaIds) && pr.escolaIds.indexOf(escId) !== -1;
        });
        if (filtered.length > 0) profs = filtered;
      }
      profSelect.innerHTML =
        '<option value=""' + (!profId ? " selected" : "") + " disabled>Selecione o professor responsável</option>" +
        profs
          .map(function (pr) {
            return '<option value="' + escapeHtml(pr.id) + '"' + (pr.id === profId ? " selected" : "") + ">" + escapeHtml(pr.nome) + " (" + escapeHtml(pr.matricula) + ")</option>";
          })
          .join("");
    }

    function renderDificuldadesCheckboxes(selected) {
      if (!difBox) return;
      var catalog = App.storage.list("dificuldades", { includeInactive: false });
      var sel = Array.isArray(selected) ? selected : [];
      difBox.innerHTML = catalog
        .map(function (d, idx) {
          var checked = sel.indexOf(d.nome) !== -1 ? " checked" : "";
          var cid = "aluno-dif-" + idx;
          return (
            '<div class="col-md-6">' +
            '  <div class="form-check">' +
            '    <input class="form-check-input js-aluno-dif" type="checkbox" value="' + escapeHtml(d.nome) + '" id="' + cid + '"' + checked + ">" +
            '    <label class="form-check-label small" for="' + cid + '">' + escapeHtml(d.nome) + "</label>" +
            "  </div>" +
            "</div>"
          );
        })
        .join("");
    }

    function getSelectedDificuldades() {
      var list = [];
      document.querySelectorAll(".js-aluno-dif:checked").forEach(function (cb) {
        list.push(cb.value);
      });
      return list;
    }

    if (prefSelect) {
      prefSelect.addEventListener("change", function () {
        populateSelects(prefSelect.value, "", "");
      });
    }
    if (escolaSelect) {
      escolaSelect.addEventListener("change", function () {
        populateSelects(prefSelect.value, escolaSelect.value, "");
      });
    }

    function setEditMode(record) {
      editingId = record ? record.id : null;
      clearFieldErrors(form);
      var nomeEl = document.getElementById("aluno-nome");
      var matEl = document.getElementById("aluno-matricula");

      if (record) {
        nomeEl.value = record.nome || "";
        matEl.value = record.matricula || "";
        document.getElementById("aluno-nascimento").value = record.dataNascimento || "";
        document.getElementById("aluno-sexo").value = record.sexo || "";
        document.getElementById("aluno-serie").value = record.serie || "";
        document.getElementById("aluno-responsavel").value = record.responsavel || "";
        document.getElementById("aluno-telefone").value = record.telefone || "";
        document.getElementById("aluno-email-responsavel").value = record.emailResponsavel || "";
        document.getElementById("aluno-endereco").value = record.endereco || "";
        document.getElementById("aluno-cidade").value = record.cidade || "";
        document.getElementById("aluno-estado").value = record.estado || "";
        document.getElementById("aluno-dificuldades").value = record.observacoesDificuldade || "";

        populateSelects(record.prefeituraId || "", record.escolaId || "", record.professorId || "");
        renderDificuldadesCheckboxes(record.dificuldades || []);

        // RN05 — Nome e Matrícula imutáveis
        nomeEl.setAttribute("readonly", "readonly");
        nomeEl.setAttribute("disabled", "disabled");
        matEl.setAttribute("readonly", "readonly");
        matEl.setAttribute("disabled", "disabled");

        submitBtn.textContent = "Salvar Alterações";
        cancelBtn.classList.remove("d-none");
        if (modeBanner) {
          modeBanner.classList.remove("d-none");
          modeBanner.textContent =
            "Editando " + record.nome + " (" + record.inscricao + ") — Nome e Matrícula são imutáveis (RN05).";
        }
        document.getElementById("aluno-serie").focus();
      } else {
        form.reset();
        nomeEl.removeAttribute("readonly");
        nomeEl.removeAttribute("disabled");
        matEl.removeAttribute("readonly");
        matEl.removeAttribute("disabled");
        populateSelects("", "", "");
        renderDificuldadesCheckboxes([]);

        submitBtn.textContent = "Cadastrar Aluno";
        cancelBtn.classList.add("d-none");
        if (modeBanner) modeBanner.classList.add("d-none");
      }
    }

    function renderTable() {
      var items = App.rules.listSorted("alunos", { includeInactive: true });
      if (!tbody) return;
      if (items.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-3">Nenhum aluno cadastrado.</td></tr>';
        return;
      }

      tbody.innerHTML = items
        .map(function (a) {
          var esc = App.storage.getById("escolas", a.escolaId);
          var prof = App.storage.getById("professores", a.professorId);
          var difCount = (a.dificuldades || []).length;
          var difSummary = difCount > 0 ? difCount + " selecionada(s)" : (a.observacoesDificuldade || "—");
          var statusBadge = a.ativo !== false
            ? '<span class="badge text-bg-success">Ativo</span>'
            : '<span class="badge text-bg-secondary">Inativo</span>';
          var toggleLabel = a.ativo !== false ? "Inativar" : "Reativar";
          return (
            "<tr>" +
            '<td class="fw-semibold">' + escapeHtml(a.nome) + '<div class="small text-muted">' + escapeHtml(a.inscricao) + " · RA: " + escapeHtml(a.matricula) + "</div></td>" +
            "<td>" + escapeHtml(a.serie) + "</td>" +
            "<td>" + escapeHtml(esc ? esc.nome : "—") + '<div class="small text-muted">Prof.: ' + escapeHtml(prof ? prof.nome : "—") + "</div></td>" +
            '<td class="small">' + escapeHtml(difSummary) + "</td>" +
            "<td>" + statusBadge + "</td>" +
            '<td class="text-nowrap">' +
            '  <button type="button" class="btn btn-sm btn-outline-brand me-1 js-edit" data-id="' + escapeHtml(a.id) + '">Editar</button>' +
            '  <button type="button" class="btn btn-sm btn-outline-warning me-1 js-toggle" data-id="' + escapeHtml(a.id) + '">' + toggleLabel + "</button>" +
            '  <button type="button" class="btn btn-sm btn-outline-danger js-delete" data-id="' + escapeHtml(a.id) + '">Excluir</button>' +
            "</td>" +
            "</tr>"
          );
        })
        .join("");

      tbody.querySelectorAll(".js-edit").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var rec = App.storage.getById("alunos", btn.getAttribute("data-id"));
          if (rec) setEditMode(rec);
        });
      });

      tbody.querySelectorAll(".js-toggle").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var rec = App.storage.getById("alunos", btn.getAttribute("data-id"));
          if (!rec) return;
          var nextActive = rec.ativo === false;
          if (nextActive) {
            var res = App.rules.toggleStatusWithAuth("alunos", rec.id, true, "");
            showFeedback(feedback, res.ok ? "success" : "danger", res.ok ? res.message : res.error);
            renderTable();
            return;
          }
          openRN08Confirm({
            description: 'Deseja inativar o cadastro do aluno "' + rec.nome + '"?',
            confirmLabel: "Confirmar Inativação",
            onConfirm: function (pwd) {
              return App.rules.toggleStatusWithAuth("alunos", rec.id, false, pwd);
            },
            onSuccess: function (res) {
              showFeedback(feedback, "success", res.message);
              if (editingId === rec.id) setEditMode(null);
              renderTable();
            }
          });
        });
      });

      tbody.querySelectorAll(".js-delete").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var rec = App.storage.getById("alunos", btn.getAttribute("data-id"));
          if (!rec) return;
          openRN08Confirm({
            description: 'Excluir permanentemente o cadastro do aluno "' + rec.nome + '"?',
            confirmLabel: "Excluir Aluno",
            onConfirm: function (pwd) {
              return App.rules.removeWithAuth("alunos", rec.id, pwd);
            },
            onSuccess: function (res) {
              showFeedback(feedback, "success", res.message);
              if (editingId === rec.id) setEditMode(null);
              renderTable();
            }
          });
        });
      });
    }

    if (cancelBtn) {
      cancelBtn.addEventListener("click", function () {
        setEditMode(null);
        showFeedback(feedback, "info", "Edição cancelada.");
      });
    }

    if (form) {
      form.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var payload = {
          nome: document.getElementById("aluno-nome").value,
          matricula: document.getElementById("aluno-matricula").value,
          dataNascimento: document.getElementById("aluno-nascimento").value,
          sexo: document.getElementById("aluno-sexo").value,
          serie: document.getElementById("aluno-serie").value,
          responsavel: document.getElementById("aluno-responsavel").value,
          telefone: document.getElementById("aluno-telefone").value,
          emailResponsavel: document.getElementById("aluno-email-responsavel").value,
          professorId: profSelect.value,
          escolaId: escolaSelect.value,
          prefeituraId: prefSelect.value,
          endereco: document.getElementById("aluno-endereco").value,
          cidade: document.getElementById("aluno-cidade").value,
          estado: document.getElementById("aluno-estado").value,
          dificuldades: getSelectedDificuldades(),
          observacoesDificuldade: document.getElementById("aluno-dificuldades").value
        };

        var res = App.rules.saveAluno(payload, editingId);
        if (!res.ok) {
          var msgs = applyFieldErrors(form, res.errors, fieldMap);
          showFeedback(feedback, "danger", msgs[0] || "Revise os campos destacados.");
          return;
        }
        clearFieldErrors(form);
        showFeedback(feedback, "success", res.message);
        setEditMode(null);
        renderTable();
      });
    }

    populateSelects("", "", "");
    renderDificuldadesCheckboxes([]);
    renderTable();
  }

  // ========================================================================
  // Bootstrap inicial da camada
  // ========================================================================
  function init() {
    if (App.storage) App.storage.load();
    initNavbarSession();
    bindMasks(document);

    var page = document.body ? document.body.getAttribute("data-page") : "";
    if (page === "login") initLoginPage();
    else if (page === "register-geral") initRegisterGeralPage();
    else if (page === "register-prefeitura") initPrefeituraPage();
    else if (page === "register-escola") initEscolaPage();
    else if (page === "register-professor") initProfessorPage();
    else if (page === "register-aluno") initAlunoPage();
  }

  App.forms = {
    maskCNPJ: maskCNPJ,
    maskCEP: maskCEP,
    maskPhone: maskPhone,
    maskMatricula: maskMatricula,
    init: init
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
