# Discalculando — Projeto-Discalculia

Website institucional e de gestão educacional do projeto **Discalculando**, desenvolvido no âmbito do **Projeto de Iniciação Científica da FATEC Ourinhos-SP** (Centro Paula Souza) em integração com o Mestrado Profissional em Mídia e Tecnologia (**PPGMiT – FAAC – UNESP Bauru**) e a **Secretaria Municipal de Educação de Ourinhos-SP**.

## Objetivo
Apoiar estudantes do Ensino Fundamental com **discalculia** ou dificuldades de aprendizagem em matemática por meio do jogo digital educativo **Discalculando**, oferecendo um portal web para:
- Divulgação científica e pedagógica sobre discalculia;
- Apresentação e acesso às atividades do jogo digital em *Pixel Art*;
- Cadastro e controle hierárquico de **Prefeituras → Escolas → Professores → Alunos** (e suas dificuldades de aprendizagem).

> Para detalhes completos de arquitetura, requisitos funcionais/não-funcionais e regras de negócio, consulte [`docs/CONTEXTO.md`](docs/CONTEXTO.md).

## Estrutura Principal
- `index.html` — Entrada na raiz (redireciona para `TelaHome/index.html`).
- `assets/css/theme.css` — Tema visual compartilhado (lousa escolar + responsividade Bootstrap 5.3.3).
- `assets/img/` — Ativos web organizados (`brand/`, `ui/`, `sprites/`) e documentados em [`assets/img/MANIFEST.md`](assets/img/MANIFEST.md).
- `TelaHome/` — Página inicial e vitrine do jogo.
- `TelaSobre/` — Informações institucionais, pesquisa e cursos envolvidos.
- `TelaLogin/` — Autenticação de usuários.
- `TelaRegisterGeral/`, `TelaRegisterPrefeitura/`, `TelaRegisterEscola/`, `TelaRegisterProfessor/`, `TelaRegisterAluno/` — Telas de cadastro conforme hierarquia do projeto.
- `docs/CONTEXTO.md` — Documento vivo de contexto técnico e funcional.
- `Doc/` e `imagens/` — Acervo documental e ativos originais preservados.

## Como Rodar Localmente

O projeto usa apenas rotas relativas e funciona em qualquer servidor HTTP estático a partir da raiz do repositório.

### Opção 1 — Python (recomendado)
```powershell
python -m http.server 8000
```
Acesse no navegador: `http://localhost:8000/`

### Opção 2 — Node.js (`npx serve`)
```powershell
npx serve -l 8000 .
```
Acesse no navegador: `http://localhost:8000/`

### Opção 3 — VS Code Live Server
Clique com o botão direito em `index.html` na raiz e selecione **Open with Live Server**.

## Licença
Este trabalho está licenciado sob a licença **Creative Commons Atribuição-NãoComercial-CompartilhaIgual (CC BY-NC-SA)** — conforme definido no relatório técnico-científico do projeto (`Doc/Readme.pdf`). É permitido remixar, adaptar e criar obras derivadas para fins não comerciais, desde que atribuídos os devidos créditos e mantida a mesma licença.
