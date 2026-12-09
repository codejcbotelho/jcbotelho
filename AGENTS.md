# Guia do Desenvolvedor & Diretrizes de IA — JC Botelho

<!-- BEGIN CENTRAL-SKILLS-INSTRUCTION -->
> **🔄 SKILLS CENTRALIZADAS & GIT COMMIT/PUSH (MANDATÓRIO — macOS & Windows / Multi-Diretório):**
> As skills compartilhadas de IA deste projeto vêm do repositório central `skills` (localizado via `$SKILLS_REPO_PATH`, `~/.skills-sync.json` ou fallback relativo `../skills`; manifesto `.agents/skills-manifest.json`).
> - **No início de toda sessão:** resgate as skills mais atualizadas (`"${SKILLS_REPO_PATH:-../skills}/bin/skills-sync" pull --project . --git-pull` no macOS/Linux, ou `python "$env:SKILLS_REPO_PATH\bin\skills-sync.py" pull --project . --git-pull` no Windows).
> - **Ao evoluir qualquer skill compartilhada:** promova de volta ao central e propague aos demais projetos com `sync --all --remote` (ou `sync --all --commit`).
> - **Commit & Push obrigatórios ao concluir alterações:** após validar lint, build e testes locais (sem commitar `.env`/segredos), sempre faça `git commit` (Conventional Commits) das alterações feitas e `git push` para o repositório remoto do projeto.
> - Regra completa: `.agents/rules/central-skills-sync.md`.
<!-- END CENTRAL-SKILLS-INSTRUCTION -->

> **🚨 INICIALIZAÇÃO DE SESSÃO MANDATÓRIA:**
> Ao iniciar **qualquer nova sessão ou tarefa**, o assistente de IA DEVE começar consultando o arquivo central:
> 📍 [`/.agents/ENTRYPOINT.md`](file:///Users/joaoclaudiobotelhorosa/Desktop/Projects/jcbotelho.com/.agents/ENTRYPOINT.md)
> e validar mentalmente o checklist de pré-requisitos de qualidade, design system Executive & Sharp (`--radius: 0px`), ícones flats SVG puros, compressão de assets e deploy S3 com CloudFront antes de propor ou executar alterações.

---

## 🏛️ 1. Arquitetura do Projeto

O projeto **jcbotelho.com** é um portfólio executivo e plataforma autoral de altíssima performance estruturado em HTML5 semântico, CSS puro e JavaScript moderno. O ecossistema é servido via **AWS S3** (`jcbotelho.com`) e distribuído globalmente pelo **Amazon CloudFront** (`EFTEVO3P436H1`).

---

## 🗺️ 2. Mapa Rápido de Arquivos (Evite Greps Globais)

Em vez de pesquisar na raiz ou fazer buscas globais recursivas, vá direto ao arquivo responsável:

### 🧠 Base de Conhecimento, Specs & Regras (`.agents/`)
| Recurso | Arquivo |
|---|---|
| Ponto de Partida Obrigatório de Boot | [`/.agents/ENTRYPOINT.md`](file:///Users/joaoclaudiobotelhorosa/Desktop/Projects/jcbotelho.com/.agents/ENTRYPOINT.md) |
| Arquitetura Geral & Esteira AWS | [`/.agents/specs/core-architecture.md`](file:///Users/joaoclaudiobotelhorosa/Desktop/Projects/jcbotelho.com/.agents/specs/core-architecture.md) |
| Design System "Executive & Sharp" | [`/.agents/rules/ui-and-tokens.md`](file:///Users/joaoclaudiobotelhorosa/Desktop/Projects/jcbotelho.com/.agents/rules/ui-and-tokens.md) |
| SEO, Metadados & Performance | [`/.agents/rules/seo-and-performance.md`](file:///Users/joaoclaudiobotelhorosa/Desktop/Projects/jcbotelho.com/.agents/rules/seo-and-performance.md) |
| Portões de Qualidade & Deploy | [`/.agents/rules/code-quality-and-gates.md`](file:///Users/joaoclaudiobotelhorosa/Desktop/Projects/jcbotelho.com/.agents/rules/code-quality-and-gates.md) |
| Checklist de Início de Sessão | [`/.agents/skills/session-init-checklist/SKILL.md`](file:///Users/joaoclaudiobotelhorosa/Desktop/Projects/jcbotelho.com/.agents/skills/session-init-checklist/SKILL.md) |
| Execução de Testes & Servidor | [`/.agents/skills/test-runner/SKILL.md`](file:///Users/joaoclaudiobotelhorosa/Desktop/Projects/jcbotelho.com/.agents/skills/test-runner/SKILL.md) |

### 🌐 Páginas & Arquivos Centrais
| Função | Arquivo |
|---|---|
| Página Principal (Home Executiva) | [`index.html`](file:///Users/joaoclaudiobotelhorosa/Desktop/Projects/jcbotelho.com/index.html) |
| Currículo & Evolução de Carreira | [`curriculo.html`](file:///Users/joaoclaudiobotelhorosa/Desktop/Projects/jcbotelho.com/curriculo.html) |
| Revista Aterrorizante (Projetos Literários) | [`revista-aterrorizante.html`](file:///Users/joaoclaudiobotelhorosa/Desktop/Projects/jcbotelho.com/revista-aterrorizante.html) |
| Página 404 Personalizada | [`404.html`](file:///Users/joaoclaudiobotelhorosa/Desktop/Projects/jcbotelho.com/404.html) |
| Folha de Estilos Global | [`styles.css`](file:///Users/joaoclaudiobotelhorosa/Desktop/Projects/jcbotelho.com/styles.css) |
| Script de Deploy Automatizado | [`publish.sh`](file:///Users/joaoclaudiobotelhorosa/Desktop/Projects/jcbotelho.com/publish.sh) |
| Script de Otimização de Imagens | [`compress_assets.py`](file:///Users/joaoclaudiobotelhorosa/Desktop/Projects/jcbotelho.com/compress_assets.py) |

---

## ⚡ 3. Regras de Ouro de Desenvolvimento

1. **Design System "Executive & Sharp":**
   - Geometria afiada com `--radius: 0px`. Tipografia `Plus Jakarta Sans` para títulos e `Inter` para corpo.
2. **Sem Emojis em Seções Executivas:**
   - Utilize sempre ícones flat em SVG puro.
3. **Compressão Automática de Assets:**
   - Sempre execute `python3 compress_assets.py --in-place` antes do deploy.
4. **Deploy Seguro com CloudFront:**
   - Publique utilizando `./publish.sh` para garantir sync no S3 e invalidação de cache na CDN.

