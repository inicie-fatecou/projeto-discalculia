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
| `sprites/coruja-joinha.png` | `Gemini_Generated_Image (9).jpeg` *(RGBA sem fundo branco)* | PNG RGBA · 288×288 | 80,7 KB | Fallback estático e versão `prefers-reduced-motion` no Hero de `TelaHome/index.html` e reação de acerto em `TelaJogos` |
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
| `sprites/numero-0.png` .. `numero-9.png` | `Doc/.../Numero 0..9.png` *(otimizados)* | PNG RGBA · até 128 px | Acervo Etapa 1 preservado intacto |
| `sprites/operador-soma.png`, `operador-subtracao.png`, `operador-multiplicacao.png`, `operador-divisao.png`, `botao-voltar.png`, `botao-avancar.png` | `Doc/.../Sprite *.png` e `botao *.png` | PNG RGBA | Controles de navegação e operadores em `TelaJogos` |

## 5. Sprites Numéricos Temáticos — Etapa 6 (`assets/img/numbers/`)

Normalizados a partir de `Doc/Sprites imagens/3_Sprites imagens/renomeados/` (`2048×2048` → `256×256` PNG RGBA com limpeza de alfa residual, recorte justo, centralização uniforme e `NearestNeighbor`), preservando todos os originais em `Doc/` e `assets/img/sprites/`.

| Destino (`assets/img/...`) | Origem preservada (`Doc/Sprites imagens/3_Sprites imagens/renomeados/`) | Formato / Dimensões | Tamanho | Uso no site |
|---|---|---|---|---|
| `numbers/numero-0.png` | `numero- 0.png` | PNG RGBA · 256×256 | 61,7 KB | Faixa numérica em `TelaHome` e atividades em `TelaJogos` |
| `numbers/numero-1.png` | `numero 1.png` | PNG RGBA · 256×256 | 24,7 KB | Faixa numérica em `TelaHome` e atividades em `TelaJogos` |
| `numbers/numero-2.png` | `numero 2.png` | PNG RGBA · 256×256 | 46,0 KB | Faixa numérica em `TelaHome` e atividades em `TelaJogos` |
| `numbers/numero-3.png` | `numero 3.png` | PNG RGBA · 256×256 | 33,2 KB | Faixa numérica em `TelaHome` e atividades em `TelaJogos` |
| `numbers/numero-4.png` | `numero 4.png` | PNG RGBA · 256×256 | 37,2 KB | Faixa numérica em `TelaHome` e atividades em `TelaJogos` |
| `numbers/numero-5.png` | `numero 5.png` | PNG RGBA · 256×256 | 37,2 KB | Faixa numérica em `TelaHome` e atividades em `TelaJogos` |
| `numbers/numero-6.png` | `numero 6.png` | PNG RGBA · 256×256 | 59,7 KB | Faixa numérica em `TelaHome` e atividades em `TelaJogos` |
| `numbers/numero-7.png` | `numero 7.png` | PNG RGBA · 256×256 | 51,4 KB | Faixa numérica em `TelaHome` e atividades em `TelaJogos` |
| `numbers/numero-8.png` | `numero 8.png` | PNG RGBA · 256×256 | 67,4 KB | Faixa numérica em `TelaHome` e atividades em `TelaJogos` |
| `numbers/numero-9.png` | `numero - 9.png` | PNG RGBA · 256×256 | 24,4 KB | Faixa numérica em `TelaHome` e atividades em `TelaJogos` |
| `numbers/numero 0 - normal.jpeg` .. `numero 9 - normal.jpeg` | Acervo numérico limpo (inclui `numero 2- normal.jpeg`, `numero 5- normal.jpeg`, `numero 6- normal.jpeg`) | JPEG | ~600 KB – 1,0 MB | Operações aritméticas (`+`, `−`, `×`, `÷`) na lousa e botões de resposta em `TelaJogos` |

## 6. GIFs Animados da Coruja (`assets/img/gifs/`)

| Destino (`assets/img/...`) | Formato | Tamanho | Uso previsto / acervo |
|---|---|---|---|
| `gifs/coruja batendo palma.gif` | GIF animado | 1,45 MB | Acervo animado de celebração da Coruja mascote |
| `gifs/coruja com ideia.gif` | GIF animado · 640×360 | 1,37 MB | Destaque principal (Hero/lousa) em `TelaHome/index.html` (com fallback estático `sprites/coruja-joinha.png` em erro e `prefers-reduced-motion`) |
| `gifs/coruja fazendoo joia.gif` | GIF animado | 2,21 MB | Acervo animado de aprovação / positivo da Coruja mascote |
