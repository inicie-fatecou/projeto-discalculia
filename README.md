# Discalculando — Projeto-Discalculia

Website institucional, portal de gestão educacional e vitrine jogável do projeto **Discalculando**, desenvolvido no âmbito do **Projeto de Iniciação Científica da FATEC Ourinhos-SP** (Centro Paula Souza) em integração com o Mestrado Profissional em Mídia e Tecnologia (**PPGMiT – FAAC – UNESP Bauru**) e a **Secretaria Municipal de Educação de Ourinhos-SP**.

## Objetivo
Apoiar estudantes do Ensino Fundamental com **discalculia** ou dificuldades de aprendizagem em matemática por meio do jogo digital educativo **Discalculando**, oferecendo um portal web para:
- Divulgação científica e pedagógica sobre discalculia;
- Atividades interativas inspiradas no GDD oficial (números, ligar pontos, sequência numérica, adição, subtração, multiplicação e divisão);
- Cadastro, consulta e controle hierárquico de **Prefeituras → Escolas → Professores (N:N) → Alunos** (com dificuldades de aprendizagem), implementando as regras **RN01–RN08** do Apêndice 2.

> Para detalhes completos de requisitos funcionais/não-funcionais e regras de negócio, consulte [`docs/CONTEXTO.md`](docs/CONTEXTO.md).

## Estrutura Principal
- `index.html` — Entrada na raiz (redireciona para `TelaHome/index.html`).
- `assets/css/theme.css` — Tema visual compartilhado (lousa escolar + responsividade Bootstrap 5.3.3 + `image-rendering: pixelated`).
- `assets/js/` — Camada modular de lógica em JavaScript puro (`window.DiscalculandoApp`):
  - `storage.js` — Persistência versionada em `localStorage`, seed inicial de demonstração e CRUD completo.
  - `rules.js` — Regras de negócio **RN01–RN08** (troca de senha no 1º acesso, vínculos, N:N, unicidade, imutabilidade, inscrição única, ordenação `pt-BR` e confirmação por senha).
  - `forms.js` — Máscaras (CNPJ, CEP, telefone, matrícula), validação acessível (`aria-live="polite"`) e integração com Login e Cadastros.
  - `games.js` — Motor leve das atividades interativas da `TelaJogos/index.html`.
- `assets/img/` — Ativos web organizados (`brand/`, `ui/`, `sprites/`) e documentados em [`assets/img/MANIFEST.md`](assets/img/MANIFEST.md).
- `TelaHome/` — Página inicial e apresentação do projeto.
- `TelaJogos/` — Página interativa de atividades matemáticas alinhadas ao GDD (`Readme.pdf`).
- `TelaSobre/` — Informações institucionais, pesquisa e cursos envolvidos.
- `TelaLogin/` — Autenticação de usuários, troca obrigatória de senha (RN01) e recuperação simulada (RF01).
- `TelaRegisterGeral/`, `TelaRegisterPrefeitura/`, `TelaRegisterEscola/`, `TelaRegisterProfessor/`, `TelaRegisterAluno/` — Fluxo completo de gestão com CRUD local, listagem alfabética e regras RN01–RN08.
- `docs/CONTEXTO.md` — Documento vivo de contexto técnico e funcional.

## Documentação Original e Sprites de Referência (`Doc/` e `imagens/`)
- A pasta local `Doc/` (contendo o relatório completo `Readme.pdf`, o `Projeto site Dsicalculando.docx.pdf` e os 53 sprites originais de Piskel em `Doc/Sprites imagens/3_Sprites imagens/`) é mantida **fora do controle de versão** via `.gitignore` para evitar binários pesados no histórico Git.
- Caso precise consultar os PDFs ou sprites brutos originais, mantenha a pasta `Doc/` localmente na raiz do clone (também disponível no repositório acadêmico/Drive citado no relatório) e consulte [`assets/img/MANIFEST.md`](assets/img/MANIFEST.md) para o mapeamento completo entre originais e ativos otimizados em `assets/img/`.
- A pasta `imagens/` permanece preservada como acervo histórico inicial.

## Como Rodar Localmente

O projeto usa apenas rotas relativas e funciona em qualquer servidor HTTP estático a partir da raiz do repositório.

### Opção 1 — Node.js (`npx serve`)
```powershell
npx serve -l 8000 .
```
Acesse no navegador: `http://localhost:8000/`

### Opção 2 — Python
```powershell
python -m http.server 8000
```
Acesse no navegador: `http://localhost:8000/`

### Opção 3 — VS Code Live Server
Clique com o botão direito em `index.html` na raiz e selecione **Open with Live Server**.

## Contas de Demonstração (Seed `localStorage`)
Para testar o fluxo de autenticação e as regras **RN01–RN08** localmente:
- **Prefeitura (1º acesso — testa RN01)**: login `pref.ourinhos` | senha `ourinhos2024`
- **Prefeitura (ativa)**: login `pref.saltogrande` | senha `salto2024`
- **Escola**: login `esc.adelaide` | senha `escola123`
- **Professor**: login `prof.anapaula` | senha `prof123`
- **Administrador demo**: login `admin` | senha `admin123`

*(Na Central de Cadastros há um botão **Restaurar dados de demonstração** para reiniciar o banco local a qualquer momento.)*

## Licença
Este trabalho está licenciado sob a licença **Creative Commons Atribuição-NãoComercial-CompartilhaIgual (CC BY-NC-SA)** — conforme definido no relatório técnico-científico do projeto (`Doc/Readme.pdf`).
