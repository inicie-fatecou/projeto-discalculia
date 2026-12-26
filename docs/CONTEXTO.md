# CONTEXTO.md — Projeto Discalculando (Projeto-Discalculia)

## 1. Visão Geral
- **Produto**: **Discalculando** — ecossistema educacional (Jogo Digital 2D + Website de gestão e divulgação) voltado ao apoio de estudantes do Ensino Fundamental com **discalculia** ou dificuldades de aprendizagem em matemática.
- **Origem institucional**: Projeto de Iniciação Científica da **FATEC Ourinhos-SP** (Centro Paula Souza), integrado ao Mestrado Profissional em Mídia e Tecnologia (**PPGMiT – FAAC – UNESP Bauru**), em parceria com a **Secretaria Municipal de Educação de Ourinhos-SP** (14 escolas municipais / ~200 alunos em salas de recurso).
- **Orientação**: Prof. Marcos Antônio Martuchi.
- **Licença**: Creative Commons **CC BY-NC-SA** (Atribuição – NãoComercial – CompartilhaIgual).
- **Repositório**: `https://github.com/inicie-fatecou/projeto-discalculia.git` (branch principal: `main`).

## 2. Objetivos e Público-Alvo
- **Objetivo do Website**:
  1. Apresentar o projeto, divulgar informações/eventos sobre discalculia e disponibilizar acesso ao jogo digital *Discalculando* (Fundamental 1 piloto; expansão para Fundamental 2).
  2. Gerenciar o cadastro, controle de acesso e acompanhamento hierárquico de **Prefeituras, Escolas, Professores e Alunos** (com suas dificuldades de aprendizagem).
- **Perfis de Usuário**:
  - **Administrador**: provisiona credenciais iniciais (usuário e senha provisórios) para Prefeituras.
  - **Prefeitura**: gerencia o próprio cadastro e suas **Escolas**; visualiza Escolas, Professores e Alunos vinculados.
  - **Escola**: vinculada a uma Prefeitura; gerencia **Professores**; visualiza Professores e Alunos.
  - **Professor**: pode atuar em **mais de uma Escola (N:N)**; gerencia **Alunos** e registra suas dificuldades de aprendizagem; visualiza apenas Alunos.
  - **Aluno**: acessa as atividades do jogo com permissão vinculada ao seu cadastro.
  - **Visitante**: acessa Home, Sobre, informações sobre discalculia e divulgação do projeto.

## 3. Regras de Negócio Essenciais
1. **Primeiro acesso**: Prefeitura recebe senha provisória e deve trocá-la após o 1º login.
2. **Hierarquia em cascata**: `Admin → Prefeitura → Escola → Professor (N:N Escolas) → Aluno`.
3. **Unicidade**: 1 conta por usuário; sem duplicidade de `login`/`CNPJ` (Prefeitura/Escola) nem de `matrícula`/aluno (Professor/Aluno).
4. **Imutabilidade**: Prefeitura/Escola não alteram `login` nem `CNPJ`; Professor/Aluno não alteram `nome` nem `matrícula`.
5. **Identificador único**: Sistema gera número de inscrição único para cadastros.
6. **Listagem**: Consultas devem ordenar registros **alfabeticamente por nome**.
7. **Segurança operacional**: Recuperação de senha via envio por e-mail; exclusão/inativação exige autenticação e confirmação de senha.

## 4. Requisitos Funcionais e Campos de Domínio
- **RF01 — Autenticação**: Login, troca de senha inicial, recuperação de senha por e-mail, controle de acesso por perfil (RBAC).
- **RF02/RF03 — Prefeitura (CRUD)**: `código*`, `nome*`, `cnpj*`, `email*`, `telefone*`, `endereço*`, `cidade`, `estado`, `cep`, `funcionário_responsável*`, `perfil*`.
- **RF04/RF05 — Escola (CRUD)**: mesmos dados institucionais + vínculo obrigatório com `prefeitura_id*`.
- **RF06/RF07 — Professor (CRUD)**: `código*`, `nome*`, `matrícula*`, `série_leciona*`, `telefone*`, `endereço*`, `email`, `perfil*`, vínculo N:N com `escola(s)*`.
- **RF08/RF09 — Aluno (CRUD)**: `código*`, `nome*`, `matrícula*`, `data_nascimento*`, `sexo*`, `série*`, `telefone*`, `endereço*`, `responsável*`, `dificuldades_aprendizagem*`, `perfil*`, vínculo com `professor`/`escola`.

## 5. Requisitos Não-Funcionais Prioritários
- **Alta**: Segurança no tráfego/acesso (`RNF01`), facilidade de aprendizagem (`RNF03`), interoperabilidade (`RNF05`), conformidade com RNs (`RNF06`), manutenibilidade/extensibilidade (`RNF07`, `RNF09`), campos intuitivos (`RNF08`), estabilidade (`RNF10`).
- **Média**: Responsividade mobile + desktop (`RNF02`), desempenho em buscas (`RNF04`).

## 6. Identidade Visual e Ativos
- **Conceito**: Lousa verde escolar com moldura de madeira marrom e detalhes em giz branco, cartões claros sobrepostos, botões em verde escuro (referência Figma em `Doc/Readme.pdf`, Figs. 40–42), logo **Fatec Ourinhos** e estética **Pixel Art 2D** do jogo.
- **Ativos existentes**:
  - `imagens/`: ativos usados no protótipo web inicial (preservados intactos).
  - `Doc/Sprites imagens/3_Sprites imagens/`: 53 sprites originais em pixel art do jogo (preservados intactos).
  - `assets/img/`: cópias otimizadas em `kebab-case` ASCII para uso em produção web, catalogadas em `assets/img/MANIFEST.md`.
  - **Regra de preservação**: Nunca apagar originais em `Doc/` ou `imagens/`.

## 7. Convenções de Engenharia
- Idioma padrão `pt-BR`, títulos semânticos e acessibilidade (`<label for>`, `alt` descritivo, contraste adequado).
- Folha de estilo compartilhada em `assets/css/theme.css` + Bootstrap 5.3.3 (CSS + Bundle JS) unificado.
- Caminhos estritamente relativos (`./`, `../`) para compatibilidade com servidor local e subdiretórios (ex.: GitHub Pages).
- Alinhamento de todos os formulários aos RFs/RNs do Apêndice 2 antes da integração com backend/persistência (etapas seguintes).
