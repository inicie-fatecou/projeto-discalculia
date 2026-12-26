# Discalculando — Projeto-Discalculia

Website institucional, portal de gestão educacional e vitrine jogável do projeto **Discalculando**, desenvolvido no âmbito do **Projeto de Iniciação Científica da FATEC Ourinhos-SP** (Centro Paula Souza), integrado ao Programa de Pós-Graduação (Mestrado Profissional) em Mídia e Tecnologia (**PPGMiT – FAAC – UNESP Bauru**) e em parceria com a **Secretaria Municipal de Educação de Ourinhos-SP**.

## Contexto Institucional e Equipe
- **Instituições parceiras**: FATEC Ourinhos-SP (Centro Paula Souza), UNESP Campus de Bauru (PPGMiT – FAAC) e Secretaria Municipal de Educação de Ourinhos-SP (14 Escolas Municipais de Ensino Fundamental com salas de recurso que atendem cerca de 200 alunos com dificuldades em matemática).
- **Orientação e pesquisa**: Prof. Marcos Antônio Martuchi.
- **Equipe de Iniciação Científica (25 discentes — Apêndice 2)**:
  - **Análise e Desenvolvimento de Sistemas (11)**: Eliana Divania de Fatima Vicente, Ingrid Oliveira da Silva, Joao Marcos da Silva Junior, Laffty Elvis de Oliveira, Marcella Aparecida da Silva, Mateus Reciputti Domingos, Mike de Oliveira Silva, Nicole de Oliveira Bitencourt, Orlando Antonio Etore Junior, Pedro Henrique Ferreira Iegler e Vinicius Kurita Yaga.
  - **Ciência de Dados (6)**: Elias Leme Gonsalves, Luna Oliveira Fernandes da Silva, Maeli Pedroso de Melo, Tamara Caroline Marcelino Costa Barros, Victor Hugo do Nascimento e Wagner Lopes Cardozo.
  - **Jogos Digitais (6)**: Gabriel José Oliveira, Jhonatan Steve Pissolito Rodling, Kauan Silva Sanches, Killian Leite Merege Belini, Patrick Gustavo da Silva Prudente e Tiago da Silva Soares Filho.
  - **Segurança da Informação (2)**: Camila Yuri Kikuchi Ferreira e Cleidiana Coutinho Rocha.
- **Alinhamento social**: ODS-4 da Agenda 2030 (educação inclusiva, equitativa e de qualidade).

## Objetivo e Requisitos Cobertos (RF01–RF09 / RN01–RN08 / RNF05)
- Divulgação científica e pedagógica sobre **discalculia**;
- Atividades interativas em *Pixel Art* alinhadas ao GDD (`TelaJogos/index.html`: Conhecendo os Números, Ligar os Pontos, Números em Sequência, Adição, Subtração, Multiplicação e Divisão) com mascote dinâmico, recompensas visuais e som via Web Audio API;
- Gestão hierárquica com **controle de acesso por perfil (RBAC)** conforme RF01–RF09:
  - **Administrador**: gestão completa de todos os módulos e backup JSON.
  - **Prefeitura**: 1º acesso com troca obrigatória de senha (RN01), edição da própria conta (RF02/RF03), gestão de suas Escolas (RF04/RF05), consulta de Professores e Alunos da sua rede e portabilidade JSON.
  - **Escola**: gestão de Professores (N:N — RN03, RF06/RF07) e acesso aos Alunos de sua unidade (RF05/RF08).
  - **Professor**: acesso exclusivo à gestão de Alunos e registro das **11 dificuldades do Quadro 1 (Vieira, 2004)** (RF06/RF08/RF09).
  - **Aluno**: acesso direto à área de Jogos (`TelaJogos/index.html`).
- **Portabilidade de dados (RNF05 / RNF07)**: exportação e importação validada de JSON do `discalculando_db_v1` na Central de Cadastros, com validação de schema (v1/v2/v3, incluindo `gameSessions`) e modal de confirmação antes de sobrescrever.
- **Acompanhamento pedagógico e conta**: Painel de Acompanhamento (`TelaDashboard/index.html`) com KPIs, gráfico de dificuldades do Quadro 1 (Vieira, 2004), tabela filtrável/ordenável de alunos e impressão limpa (`@media print`), além de `TelaPerfil/index.html` para edição segura de dados próprios (RN05), troca de senha (RN01) e inativação/exclusão da conta (RN08).

> Para detalhes completos de requisitos funcionais/não-funcionais e regras de negócio, consulte [`docs/CONTEXTO.md`](docs/CONTEXTO.md).

## Estrutura Principal
- `index.html` — Entrada na raiz (redireciona para `TelaHome/index.html`).
- `assets/css/theme.css` — Tema visual compartilhado (lousa escolar, cabeçalho unificado, responsividade Bootstrap 5.3.3 e `image-rendering: pixelated`).
- `assets/js/` — Camada modular em JavaScript puro (`window.DiscalculandoApp`):
  - `storage.js` — Persistência versionada (`discalculando_db_v1`, schema v3 com `gameSessions`), catálogo Quadro 1 (Vieira, 2004), CRUD, migração automática v1/v2 → v3 e exportação/importação JSON validada.
  - `rules.js` — Controle de acesso RBAC (RF01–RF09), escopo de sessões de jogo, atualização segura do próprio perfil e regras RN01–RN08.
  - `forms.js` — Máscaras (CNPJ, CEP, telefone, matrícula), validação acessível (`aria-live="polite"`), boas-vindas e atalhos por perfil (`TelaInicioPerfil/index.html`), gestão de Perfil, bloqueio de UI por perfil e portabilidade JSON.
  - `games.js` — Motor interativo das 7 atividades do GDD com mascote contextual, confetes, Web Audio API e salvamento automático de sessões (`gameSessions`) com resumo de evolução.
  - `dashboard.js` — Controlador do Painel de Acompanhamento (`TelaDashboard/index.html`) com KPIs, gráfico SVG/HTML de dificuldades, filtros/ordenação e impressão.
- `assets/img/` — Ativos web otimizados (`brand/`, `ui/`, `sprites/`) documentados em [`assets/img/MANIFEST.md`](assets/img/MANIFEST.md).
- `TelaHome/`, `TelaInicioPerfil/`, `TelaJogos/`, `TelaDashboard/`, `TelaPerfil/`, `TelaSobre/`, `TelaLogin/`, `TelaRecuperarSenha/`, `TelaRegisterGeral/`, `TelaRegisterPrefeitura/`, `TelaRegisterEscola/`, `TelaRegisterProfessor/`, `TelaRegisterAluno/`.

## Documentação Original e Sprites de Referência (`Doc/` e `imagens/`)
- A pasta local `Doc/` (`Readme.pdf`, `Projeto site Dsicalculando.docx.pdf` e sprites originais de Piskel) permanece **fora do controle de versão** via `.gitignore` para evitar binários pesados no Git. Consulte [`assets/img/MANIFEST.md`](assets/img/MANIFEST.md) para o rastreamento completo dos ativos otimizados.
- A pasta `imagens/` permanece preservada como acervo histórico inicial.

## Como Rodar Localmente
```powershell
npx serve -l 8000 .
```
Ou com Python: `python -m http.server 8000` (ou **Go Live** no VS Code). Acesse `http://localhost:8000/`.

## Contas de Demonstração (`localStorage`)
- **Prefeitura (1º acesso — testa RN01)**: `pref.ourinhos` / `ourinhos2024`
- **Prefeitura (ativa)**: `pref.saltogrande` / `salto2024`
- **Escola**: `esc.adelaide` / `escola123`
- **Professor**: `prof.anapaula` / `prof123`
- **Aluno (acesso a Jogos)**: `ra-2024001` / `aluno123`
- **Administrador demo**: `admin` / `admin123`

## Licença
Este trabalho está licenciado sob a licença **Creative Commons Atribuição-NãoComercial-CompartilhaIgual (CC BY-NC-SA)** — conforme definido no relatório técnico-científico do projeto (`Readme.pdf`). É permitido remixar, adaptar e criar obras derivadas para fins não comerciais, desde que atribuídos os devidos créditos e mantida a mesma licença.
