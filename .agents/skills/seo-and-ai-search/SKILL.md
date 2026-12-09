---
name: seo-and-ai-search
description: >-
  Use when optimizing websites, portals, or web apps for technical SEO, crawlability,
  Core Web Vitals (LCP, INP, CLS, TTFB), canonical URLs and 301 redirect chains,
  Schema.org JSON-LD (WebSite, Article, SoftwareApplication, VideoGame, Movie, Person,
  BreadcrumbList, FAQPage), OpenGraph/Twitter Cards, robots.txt/sitemap.xml, and
  Generative Engine Optimization (GEO) for AI search engines (Google AI Overviews, Perplexity, ChatGPT Search).
---

# 🔍 Skill: Technical SEO & AI Search Optimization (GEO)

> **Propósito:** Maximizar rastreabilidade, indexação limpa, Core Web Vitals de excelência e autoridade orgânica tanto em buscadores tradicionais (**Google, Bing**) quanto em motores generativos com IA (**Google AI Overviews, Perplexity, ChatGPT Search**) por meio de SEO técnico rigoroso, dados estruturados Schema.org e **Generative Engine Optimization (GEO)**.
> **Contexto do Projeto:** Consulte `.agents/rules/seo-*.md` e `.agents/ENTRYPOINT.md` do projeto atual para convenções canônicas de URL (ex: sufixo `.html`), políticas de 301, domínio definitivo e invalidação de CDN.

---

## 🏛️ 1. Crawlability, URLs Canônicas & Redirecionamentos 301

1. **Arquitetura Canônica Consistente:**
   - Toda página pública DEVE declarar `<link rel="canonical" href="https://..." />` autorreferente apontando para a URL definitiva (mesmo protocolo `https`, escolha fixa entre `www` vs ápice, e consistência de barra final ou sufixo `.html`).
   - Em SPAs cujo conteúdo público precisa ranquear (portfólios, portais, landing pages), prefira **SSR, SSG ou pré-renderização** — nunca entregue `<div id="root"></div>` vazio para crawlers em páginas estratégicas de aquisição.
2. **Controle de Crawl Budget & Conteúdo Duplicado:**
   - Páginas de busca interna, filtros facetados combinatórios, páginas de login/painel e parâmetros de tracking (`?utm_*`) não devem gerar duplicidade indexada (`<meta name="robots" content="noindex, follow">` ou `canonical` apontando para a URL limpa).
   - Em projetos multilíngues, declare `hreflang` bidirecional + `x-default`.
3. **Redirecionamentos 301 Sem Cadeias:**
   - Qualquer alteração de slug/categoria exige redirecionamento permanente **301** (nunca `302` para mudanças definitivas).
   - Achate cadeias (`A -> B` e `B -> C` vira `A -> C`) e invalide imediatamente o cache na CDN CloudFront.

---

## ⚡ 2. Core Web Vitals (Playbook de Engenharia)

| Métrica | Meta Profissional | Técnicas Obrigatórias |
|---|---|---|
| **LCP** (Largest Contentful Paint) | **`< 2.0s`** (`<= 2.5s` bom) | Hero/banner em **WebP/AVIF** com `fetchpriority="high"` (e **nunca** `loading="lazy"` na imagem LCP!), `preload` de fontes críticas com `font-display: swap`, CDN CloudFront + Brotli + HTTP/3. |
| **CLS** (Cumulative Layout Shift) | **`< 0.05`** (`<= 0.1` bom) | `width`/`height` ou `aspect-ratio` explícitos em todas as imagens, vídeos, banners e skeletons; reservar espaço para fontes e banners dinâmicos. |
| **INP** (Interaction to Next Paint) | **`< 200ms`** | Eliminar tarefas longas (> 50ms) na thread principal JS, code-splitting, debounce em filtros e uso de `content-visibility: auto` em seções longas abaixo da dobra. |
| **TTFB** (Time to First Byte) | **`< 30ms`** (edge cache) / `< 200ms` origem | Cache agressivo no CloudFront com `Cache-Control` calibrado para páginas públicas. |

---

## 🏷️ 3. Dados Estruturados (Schema.org JSON-LD) & Social Graph

1. **Escolha do Tipo Schema.org por Domínio:**
   - **Portal / Home:** `WebSite` (com `SearchAction` se houver busca) + `Organization` ou `Person`.
   - **Artigos / Contos / Blog:** `Article` (`headline`, `description`, `image`, `datePublished`, `dateModified`, `author`, `publisher`, `mainEntityOfPage`).
   - **Apps / SaaS:** `SoftwareApplication` (`operatingSystem`, `applicationCategory`, `offers`).
   - **Jogos Multiplataforma:** `VideoGame` (`name`, `genre`, `gamePlatform`, `operatingSystem`, `playMode`, `image`).
   - **Cinema / Portfólio Audiovisual:** `Movie` / `CreativeWork` (`director`, `datePublished`, `award`, `image`).
   - **Navegação & Dúvidas:** `BreadcrumbList` e `FAQPage`.
2. **Social Graph Completo (OpenGraph + Twitter Cards):**
   - Toda página pública deve definir `og:type`, `og:site_name`, `og:title`, `og:description`, `og:image` (1200×630 ou 16:9 em WebP/JPEG com URL absoluta `https://`), `og:url` e `twitter:card="summary_large_image"`.

---

## 🤖 4. Generative Engine Optimization (GEO — Buscadores com IA)

Motores generativos (**Google AI Overviews, Perplexity, ChatGPT Search**) priorizam páginas com alta clareza semântica, densidade factual e estrutura extraível:

1. **Hierarquia Semântica Limpa:** Um único `<h1>` claro por página, seguido de `<h2>`/`<h3>` descritivos (em forma de tópicos ou perguntas diretas) e parágrafos objetivos.
2. **Resposta Direta / Definição nas Primeiras 40–50 Palavras:** Apresente claramente o que é a obra, produto, jogo ou serviço logo na abertura — multiplica a taxa de citação direta em resumos de IA.
3. **Estrutura Citável & Entidades:** Utilize tabelas comparativas, fichas técnicas estruturadas, listas com fatos verificáveis, autoria clara e datas explícitas (`datePublished`/`dateModified`).
4. **Crawlers, `robots.txt`, `sitemap.xml` & `llms.txt`:**
   - Libere crawlers de busca legítimos (`Googlebot`, `Bingbot`, `OAI-SearchBot`, `PerplexityBot`) nas rotas públicas e bloqueie áreas privadas (`/api/`, `/painel/`, `/admin/`, `/minha-conta`).
   - Mantenha `sitemap.xml` válido (apenas URLs canônicas HTTP `200`, sem redirecionamentos nem `noindex`) com `lastmod` real.
   - Para produtos técnicos/documentações/plataformas, considere disponibilizar `/llms.txt` resumindo as páginas canônicas principais em Markdown limpo.

---

## 📋 5. Checklist de Auditoria SEO & GEO

- [ ] `<title>` único (`<= 60` chars), `<meta name="description">` persuasiva (`140–160` chars) e apenas um `<h1>` por página?
- [ ] `<link rel="canonical">` autorreferente válido e mudanças de slug protegidas com 301 sem cadeias + invalidação CDN?
- [ ] Imagem LCP em WebP/AVIF com `fetchpriority="high"` (sem `loading="lazy"`) e todas as imagens com `alt` + dimensões (`CLS < 0.05`)?
- [ ] JSON-LD (`Article`/`VideoGame`/`Movie`/`SoftwareApplication`/`BreadcrumbList`) e OpenGraph/Twitter Cards completos com URLs absolutas?
- [ ] `robots.txt` e `sitemap.xml` respondendo HTTP `200` com apenas URLs canônicas indexáveis?
- [ ] Abertura da página sintetiza o tema/proposta nas primeiras 45 palavras para citação por motores de IA (GEO)?
