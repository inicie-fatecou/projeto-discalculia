# Manifesto de Ativos Visuais (`assets/img/`)

Todos os arquivos originais em `Doc/` e `imagens/` foram **preservados intactos**.  
Um backup das versões iniciais da Etapa 1 foi salvo em `assets/img/_backup-etapa1/` (`sprites/` e `ui/`) antes da atualização de direção de arte.

Todas as novas artes seguem direção visual unificada de **Pixel Art 16-bit limpa e acolhedora**, com contorno escuro consistente (`#1E2923` / `#17211B`), paleta harmônica com o tema lousa escolar (`#175935`, `#237A4B`, `#A7D7B8`, `#6E472B`, `#9C663B`, `#E6C79C`), recorte automático e extração limpa de fundo transparente **RGBA** via flood-fill + remoção de halo + `NearestNeighbor` (`image-rendering: pixelated` no CSS).

## 1. Marca (`assets/img/brand/`)

| Destino (`assets/img/...`) | Origem | Formato / Dimensões | Tamanho | Uso no site |
|---|---|---|---|---|
| `brand/logo-fatec.jpg` | `imagens/logoFatec.jpeg` | JPEG · 225×225 | 10,8 KB | Rodapé institucional, Login e Tela Sobre |

## 2. Interface (`assets/img/ui/`)

| Destino (`assets/img/...`) | Origem | Formato / Dimensões | Tamanho | Uso no site |
|---|---|---|---|---|
| `ui/avatar-usuario.png` | `imagens/do-utilizador.png` *(otimizado)* | PNG RGBA · 128×128 | 2,5 KB | Ícone de perfil na navbar das telas de sistema |
| `ui/quadro-borda.png` | `Doc/.../Quadro - Borda.png` *(otimizado)* | PNG RGBA · 1280×719 | 10,0 KB | Referência/moldura de lousa escolar |

## 3. Artes Atualizadas — Redesign Pixel Art Unificado (`assets/img/sprites/`)

| Destino (`assets/img/...`) | Origem / Processo | Formato / Dimensões | Tamanho | Backup Etapa 1 | Uso no site |
|---|---|---|---|---|---|
| `sprites/coruja-mascote.png` | Redesign Pixel Art baseado na referência da coruja (`Doc/.../mascote.gif` e Fig. 31 do `Readme.pdf`) + extração RGBA flood-fill + `NearestNeighbor` | PNG RGBA · 256×256 | 64,7 KB | `_backup-etapa1/sprites/mascote.gif` | Hero da `TelaHome`, cabeçalho de `TelaLogin` e destaque de `TelaSobre` |
| `sprites/operacao-adicao.png` | Redesign Pixel Art (sheet 2×2 unificado, azul `#1D6FD6`, outline `#1E2923`) + recorte/padding 16 px RGBA | PNG RGBA · 256×256 | 57,2 KB | `_backup-etapa1/sprites/operacao-adicao.png` | Card "Adição" em `TelaHome` |
| `sprites/operacao-subtracao.png` | Redesign Pixel Art (sheet 2×2 unificado, âmbar `#D96B27`, outline `#1E2923`) + recorte/padding 16 px RGBA | PNG RGBA · 256×256 | 51,8 KB | `_backup-etapa1/sprites/operacao-subtracao.png` | Card "Subtração" em `TelaHome` |
| `sprites/operacao-multiplicacao.png` | Redesign Pixel Art (sheet 2×2 unificado, roxo `#6A4C93`, outline `#1E2923`) + recorte/padding 16 px RGBA | PNG RGBA · 256×256 | 63,0 KB | `_backup-etapa1/sprites/operacao-multiplicacao.png` | Card "Multiplicação" em `TelaHome` |
| `sprites/operacao-divisao.png` | Redesign Pixel Art (sheet 2×2 unificado, esmeralda `#1B8A6B`, outline `#1E2923`) + recorte/padding 16 px RGBA | PNG RGBA · 256×256 | 57,6 KB | `_backup-etapa1/sprites/operacao-divisao.png` | Card "Divisão" em `TelaHome` |
| `sprites/aluno.png` | Redesign Pixel Art (par sincronizado de estudantes, uniforme verde institucional + mochila marrom) + alinhamento de base RGBA | PNG RGBA · 256×256 | 39,6 KB | `_backup-etapa1/sprites/aluno.png` | Seção "Acompanhamento pela comunidade escolar" em `TelaHome` |
| `sprites/aluna.png` | Redesign Pixel Art (par sincronizado de estudantes, uniforme verde institucional + mochila marrom) + alinhamento de base RGBA | PNG RGBA · 256×256 | 45,0 KB | `_backup-etapa1/sprites/aluna.png` | Seção "Acompanhamento pela comunidade escolar" em `TelaHome` |
| `sprites/escola.png` | Redesign Pixel Art (fachada escolar brasileira 4:3, céu em faixas limpas, gramado suave, telhado terracota e detalhes verde institucional) | PNG RGB · 640×480 | 560,7 KB | `_backup-etapa1/sprites/escola.png` | Seção "O que o Discalculando oferece" em `TelaHome` |
| `sprites/livro-verde.png` | Redesign Pixel Art (sheet 2×2 isométrico, capa `#175935` + símbolo `+`) + trim/padding 10 px RGBA | PNG RGBA · 160×160 | 24,3 KB | `_backup-etapa1/sprites/livro-verde.png` | Navbar, `TelaHome`, `TelaSobre`, `TelaRegisterGeral`, `TelaRegisterPrefeitura` |
| `sprites/livro-azul.png` | Redesign Pixel Art (sheet 2×2 isométrico, capa `#1D6FD6` + símbolo `−`) + trim/padding 10 px RGBA | PNG RGBA · 160×160 | 24,2 KB | `_backup-etapa1/sprites/livro-azul.png` | `TelaHome`, `TelaSobre`, `TelaRegisterGeral`, `TelaRegisterEscola` |
| `sprites/livro-roxo.png` | Redesign Pixel Art (sheet 2×2 isométrico, capa `#6A4C93` + símbolo `×`) + trim/padding 10 px RGBA | PNG RGBA · 160×160 | 22,9 KB | `_backup-etapa1/sprites/livro-roxo.png` | `TelaHome`, `TelaSobre`, `TelaRegisterGeral`, `TelaRegisterProfessor` |
| `sprites/livro-vinho.png` | Redesign Pixel Art (sheet 2×2 isométrico, capa vinho `#8C2D46` + símbolo `÷`) + trim/padding 10 px RGBA | PNG RGBA · 160×160 | 23,7 KB | `_backup-etapa1/sprites/livro-vermelho.png` | `TelaHome`, `TelaSobre`, `TelaRegisterGeral`, `TelaRegisterAluno` |

## 4. Sprites Originais Otimizados da Etapa 1 (Mantidos em `assets/img/sprites/`)

| Destino (`assets/img/...`) | Origem preservada | Formato / Dimensões | Uso no site |
|---|---|---|---|
| `sprites/lousa-destaque.png` | `Doc/.../Lousa.png` *(recorte alpha)* | PNG RGBA · 640×365 | Hero da `TelaHome` e tela de entrada `index.html` |
| `sprites/lousa-titulo.png` | `Doc/.../Lousa_0.png` | PNG · 700×361 | Banner alternativo com título pixel art |
| `sprites/mascote.gif` | `Doc/.../mascote.gif` | GIF animado · 273×222 | Referência animada original preservada |
| `sprites/balao-fala.png` | `Doc/.../Balão de fala.png` | PNG RGBA · 256×183 | Apoio a diálogos/dicas em etapas futuras |
| `sprites/livro-escuro.png` | `Doc/.../Livro Escuro.png` | PNG RGBA · 160×80 | Variante adicional preservada |
| `sprites/livro-vermelho.png` | `Doc/.../Livro Vermelho.png` | PNG RGBA · 160×80 | Substituído nas telas por `livro-vinho.png` (mantido por compatibilidade; candidato a limpeza na Etapa 2) |
| `sprites/numero-0.png` .. `numero-9.png` | `Doc/.../Numero 0..9.png` | PNG RGBA · até 128 px | Faixa numérica lúdica em `TelaHome` |
| `sprites/operador-soma.png`, `operador-subtracao.png`, `operador-multiplicacao.png`, `operador-divisao.png` | `Doc/.../Sprite +,-,x,divisao.png` | PNG RGBA · até 128 px | Operadores visuais para a futura Tela de Jogos |
| `sprites/botao-voltar.png`, `sprites/botao-avancar.png` | `Doc/.../botao back/Next.png` | PNG RGBA · 15×16 / 16×17 | Controles de navegação para atividades futuras |
