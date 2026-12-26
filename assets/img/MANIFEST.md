# Manifesto de Ativos Visuais (`assets/img/`)

Todos os arquivos originais em `Doc/` e `imagens/` foram **preservados intactos**.

Todos os sprites da Etapa 1 e Etapa 3 seguem direção visual unificada em **Pixel Art**, com fundo transparente **RGBA** (extração limpa sem halo branco/magenta via flood-fill + limpeza de franja + `NearestNeighbor`) e `image-rendering: pixelated` no CSS.

## 1. Marca (`assets/img/brand/`)

| Destino (`assets/img/...`) | Origem preservada | Formato / Dimensões | Tamanho | Uso no site |
|---|---|---|---|---|
| `brand/coruja-cabecalho.png` | `Doc/Sprites imagens/3_Sprites imagens/cabecaclho.png` *(otimizado RGBA)* | PNG RGBA · 128×128 | 21,5 KB | Cabeçalho unificado (`navbar-brand`) em todas as páginas |
| `brand/logo-fatec.jpg` | `imagens/logoFatec.jpeg` | JPEG · 225×225 | 10,8 KB | Rodapé institucional, Login e Tela Sobre |

## 2. Interface (`assets/img/ui/`)

| Destino (`assets/img/...`) | Origem preservada | Formato / Dimensões | Tamanho | Uso no site |
|---|---|---|---|---|
| `ui/avatar-usuario.png` | `imagens/do-utilizador.png` *(otimizado)* | PNG RGBA · 128×128 | 2,5 KB | Ícone de perfil na navbar |
| `ui/quadro-borda.png` | `Doc/.../Quadro - Borda.png` *(otimizado)* | PNG RGBA · 1280×719 | 10,0 KB | Referência/moldura de lousa escolar |

## 3. Mascote e Cenas Contextuais — Etapa 3 (`assets/img/sprites/`)

| Destino (`assets/img/...`) | Origem preservada (`Doc/Sprites imagens/3_Sprites imagens/`) | Formato / Dimensões | Tamanho | Uso no site |
|---|---|---|---|---|
| `sprites/coruja-joinha.png` | `Gemini_Generated_Image (9).jpeg` *(RGBA sem fundo branco)* | PNG RGBA · 288×288 | 80,7 KB | Destaque principal (Hero) em `TelaHome/index.html` |
| `sprites/coruja-trofeu.png` | `Gemini_Generated_Image (10).jpeg` *(auditado: válido, coruja com troféu)* | PNG RGBA · 288×288 | 91,5 KB | Celebração de rodada concluída / marco de combo em `TelaJogos` |
| `sprites/coruja-aprovado.png` | `Gemini_Generated_Image (3).jpeg` *(RGBA sem fundo branco)* | PNG RGBA · 288×288 | 79,9 KB | Reação temporária de acerto em `TelaJogos` |
| `sprites/coruja-anotando.png` | `Gemini_Generated_Image (4).jpeg` *(RGBA sem fundo branco)* | PNG RGBA · 288×288 | 88,2 KB | Apoio visual em `TelaLogin/main.html` e `TelaRegisterGeral/index.html` |
| `sprites/coruja-calculadora.png` | `Gemini_Generated_Image (1).jpeg` *(RGBA sem fundo branco)* | PNG RGBA · 288×288 | 88,5 KB | Mascote contextual nas 4 operações (`+`, `−`, `×`, `÷`) em `TelaJogos` |
| `sprites/coruja-geometria.png` | `Gemini_Generated_Image (2).jpeg` *(RGBA sem fundo branco)* | PNG RGBA · 288×288 | 83,5 KB | Mascote contextual em Números, Ligar Pontos e Sequência em `TelaJogos` |
| `sprites/coruja-aluna-mesa.png` | `Gemini_Generated_Image (6).jpeg` *(RGBA sem fundo branco)* | PNG RGBA · 372×384 | 186,6 KB | Ilustração contextual em `TelaRegisterAluno/main.html` |
| `sprites/coruja-aluno-estudo.png` | `Gemini_Generated_Image (5).jpeg` *(RGBA sem fundo branco)* | PNG RGBA · 384×364 | 206,8 KB | Ilustração institucional/pedagógica em `TelaSobre/index.html` |
| `sprites/coruja-aluna-estrela.png` | `Gemini_Generated_Image (8).jpeg` *(RGBA sem fundo branco)* | PNG RGBA · 384×352 | 150,2 KB | Bloco de comunidade/engajamento em `TelaHome/index.html` |
| `sprites/coruja-aluno-estrela.png` | `Gemini_Generated_Image (7).jpeg` *(RGBA sem fundo branco)* | PNG RGBA · 384×331 | 144,1 KB | Bloco de fluxo/engajamento em `TelaHome/index.html` |

## 4. Sprites Pixel Art da Etapa 1 (`assets/img/sprites/`)

| Destino (`assets/img/...`) | Origem / Processo | Formato / Dimensões | Uso no site |
|---|---|---|---|
| `sprites/coruja-mascote.png` | Redesign Pixel Art baseado em `Doc/.../mascote.gif` | PNG RGBA · 256×256 | Fallback/referência do mascote clássico |
| `sprites/operacao-adicao.png`, `operacao-subtracao.png`, `operacao-multiplicacao.png`, `operacao-divisao.png` | Pacote Pixel Art unificado das 4 operações | PNG RGBA | Cards das 4 operações em `TelaHome` e menu de `TelaJogos` |
| `sprites/aluno.png`, `sprites/aluna.png` | Redesign Pixel Art sincronizado | PNG RGBA · 256×256 | Sprites individuais de estudantes |
| `sprites/escola.png` | Redesign Pixel Art fachada escolar 4:3 | PNG RGB · 640×480 | Seção "O que o Discalculando oferece" em `TelaHome` |
| `sprites/livro-verde.png`, `livro-azul.png`, `livro-roxo.png`, `livro-vinho.png` | Pacote Pixel Art isométrico 4 livros | PNG RGBA · 160×160 | Cards de cadastros, cursos (`TelaSobre`) e menu de `TelaJogos` |
| `sprites/lousa-destaque.png`, `lousa-titulo.png`, `mascote.gif`, `balao-fala.png`, `livro-escuro.png`, `livro-vermelho.png` | Originais otimizados da Etapa 1 (`Doc/...`) | PNG / GIF | Hero da Home, entrada `index.html` e referências |
| `sprites/numero-0.png` .. `numero-9.png` | `Doc/.../Numero 0..9.png` *(otimizados)* | PNG RGBA · até 128 px | Faixa numérica na Home e atividades de `TelaJogos` |
| `sprites/operador-soma.png`, `operador-subtracao.png`, `operador-multiplicacao.png`, `operador-divisao.png`, `botao-voltar.png`, `botao-avancar.png` | `Doc/.../Sprite *.png` e `botao *.png` | PNG RGBA | Controles de navegação e operadores em `TelaJogos` |
