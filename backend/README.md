# Discalculando API — Fundação Backend (Node.js + Express + PostgreSQL)

Base estrutural da API REST do projeto **Discalculando** (FATEC Ourinhos-SP · PPGMiT UNESP Bauru · SME Ourinhos-SP), projetada para evoluir o portal estático sem quebrar o funcionamento atual em `localStorage`.

---

## Modo Demo (`localStorage`) vs. Modo API (`PostgreSQL`)

| Aspecto | Modo Demo (`localStorage` · GitHub Pages / Go Live) | Modo API (`backend/` · Node.js + PostgreSQL) |
|---|---|---|
| **Onde roda** | 100% no navegador (estático, sem servidor) | Servidor Node.js 20+ conectado a PostgreSQL 15+ |
| **Persistência** | `discalculando_db_v1` (`schema v3`) local por navegador | Banco relacional centralizado (`db/schema.sql`) |
| **Autenticação** | Sessão local em `localStorage` com contas demo | JWT assinado (`Bearer`) + senhas com hash `bcrypt` |
| **Segurança & RN01/RN08** | Validada no front-end (`assets/js/rules.js`) | Enforçada no servidor via `middlewares/auth.js` + `audit_logs` |
| **Multi-dispositivo / Rede** | Exportação/Importação manual de JSON (RNF05) | Tempo real entre Prefeitura, Escolas, Professores e Alunos |
| **Uso indicado** | Demonstrações, apresentações acadêmicas e GitHub Pages | Piloto escolar real nas 14 EMEFs e produção |

> **Importante**: o front-end estático na raiz do repositório continua operando normalmente no **Modo Demo (`localStorage`)** sem depender deste servidor estar ligado.

---

## Estrutura de Pastas (`backend/`)

```text
backend/
├── .env.example                 # Modelo de variáveis de ambiente
├── package.json                 # Dependências e scripts (dev, start, check)
├── README.md                    # Este guia
├── db/
│   ├── schema.sql               # DDL PostgreSQL (prefeituras, escolas, turmas, usuarios, N:N, reset tokens, game_sessions, audit_logs)
│   └── seed.sql                 # Dados fictícios iniciais (ADMIN, PREFEITURA, ESCOLA, PROFESSOR, ALUNO)
└── src/
    ├── server.js                # Entrypoint Express, CORS, Helmet, /api/v1/health e error handler JSON
    ├── config/
    │   ├── env.js               # Leitura e normalização de variáveis de ambiente
    │   └── db.js                # Pool PostgreSQL (pg) com healthcheck lazy
    ├── middlewares/
    │   ├── auth.js              # Validação JWT, RN01, RBAC por perfil e escopo (prefeitura_id / escola_id)
    │   └── errorHandler.js      # X-Request-Id, 404 e envelope padrão { code, message, requestId }
    └── routes/
        ├── auth.routes.js       # Login, troca de senha (RN01), recuperação por protocolo e /me
        ├── users.routes.js      # CRUD de usuários com RN02–RN08 e ordenação RN07
        ├── sessions.routes.js   # Registro e consulta de game_sessions (espelho schema v3)
        └── dashboard.routes.js  # KPIs, Quadro 1 (Vieira, 2004), taxa por turma e detalhes do aluno
```

---

## Como Rodar Localmente

### 1. Pré-requisitos
- **Node.js 20+** (`node -v`)
- **PostgreSQL 15+** (local ou container Docker)

### 2. Configurar variáveis de ambiente
```powershell
cd backend
Copy-Item .env.example .env
```
Edite `backend/.env` ajustando `DATABASE_URL`, `JWT_SECRET` (chave forte com 32+ caracteres) e `CORS_ORIGIN` (ex.: porta do Go Live `http://127.0.0.1:5500` ou `http://localhost:8000`).

### 3. Criar o banco e executar `schema.sql`, `seed.sql` e hashes bcrypt de desenvolvimento
```powershell
# Exemplo com psql local (crie o banco discalculando_db antes)
psql "$env:DATABASE_URL" -f db/schema.sql
psql "$env:DATABASE_URL" -f db/seed.sql

# Aplica hashes bcrypt reais nas 7 contas demo locais (recusa rodar em NODE_ENV=production)
node db/update-seed-passwords.js
```
> **Credencial padrão de desenvolvimento local (NUNCA usar em produção):** o script `db/update-seed-passwords.js` define a senha `Discalculando@2026` (ou o valor de `SEED_DEV_PASSWORD`) com `bcryptjs` para as 7 contas fictícias (`admin`, `pref.ourinhos`, `pref.saltogrande`, `esc.adelaide`, `prof.anapaula`, `ra-2024001`, `ra-2024002`). A conta `pref.ourinhos` inicia com `must_change_password = TRUE` para validação da regra `RN01`.

### 4. Instalar dependências e iniciar o servidor
```powershell
cd backend
npm install
npm run check   # valida sintaxe de todos os arquivos em src/
npm run dev     # inicia com reload automático (node --watch)
```

### 5. Testar o Healthcheck
```powershell
curl http://localhost:3001/api/v1/health
```
Resposta esperada (`200 OK`):
```json
{
  "ok": true,
  "service": "discalculando-api",
  "version": "0.1.0",
  "schemaVersion": 3,
  "environment": "development",
  "database": {
    "configured": true,
    "connected": true,
    "mode": "postgresql"
  },
  "timestamp": "2026-12-27T15:30:00.000Z",
  "requestId": "..."
}
```

---

## Mapa de Endpoints (v1)

- `GET /api/v1/health` — Saúde da API e conectividade com PostgreSQL.
- **Auth (`/api/v1/auth`)**: `POST /login`, `POST /change-password`, `POST /forgot-password`, `POST /reset-password`, `GET /me`.
- **Users (`/api/v1/users`)**: `GET /`, `GET /:id`, `POST /`, `PATCH /:id`, `PATCH /:id/status`, `DELETE /:id`.
- **Sessions (`/api/v1/sessions`)**: `GET /`, `POST /`, `GET /summary/me`.
- **Dashboard (`/api/v1/dashboard`)**: `GET /overview`, `GET /difficulties`, `GET /class-accuracy`, `GET /students/:id`.

Todas as respostas de erro seguem o envelope padronizado:
```json
{
  "code": "RBAC_FORBIDDEN",
  "message": "Perfil 'ALUNO' não possui permissão para esta operação.",
  "requestId": "c8c7f29a-..."
}
```
