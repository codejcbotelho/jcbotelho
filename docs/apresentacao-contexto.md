# Contexto & Continuidade — Apresentação Executiva (`/apresentacao`)

> **Finalidade:** Documento de handoff para retomar o trabalho da apresentação executiva de **João Claudio Botelho Rosa (JC Botelho)** em qualquer outro computador (macOS ou Windows) sem perda de contexto.
> **Nota de publicação:** A pasta `docs/` já é excluída automaticamente do deploy público no S3 (`--exclude "docs/*"` em `publish.sh`), mas é versionada no Git para sincronizar entre máquinas.

---

## 1. Visão Geral & Direção Visual

- **Rota:** `/apresentacao/` (página `noindex, nofollow` para apresentação executiva privada/direta).
- **Objetivo narrativo:** Apresentar a trajetória, profundidade técnica (Rede + Itaú + IAM), resultados de negócio, gestão de pessoas e prontidão de JC Botelho para uma **oportunidade de Gerência**, destacando sua posição única como ponte entre a **profundidade na Rede** e a agenda estratégica **Uma Só PJ** do Itaú.
- **Identidade visual & regras invioláveis:**
  - **Itaú Deep Navy Grainy Gradient** (`#000818` → `#000e29` → `#00296b`) com acentos cirúrgicos em **Laranja Itaú (`#ec7000`)** e azul-gelo (`#93c5fd`).
  - **Executive & Sharp (`--radius: 0px`)**: cantos retos em todos os cards, botões, badges e molduras (círculos `50%` permitidos apenas na esfera pulsante da capa, mini orb do HUD e pontos de linha do tempo/eyebrow).
  - **Zero emojis**: apenas ícones **SVG flat inline** monocromáticos.
  - **Tipografia:** `Plus Jakarta Sans` (títulos, métricas com `tabular-nums`) e `Inter` (corpo).
  - **Zero scroll vertical em `1280×720` e `1440×900`**: todos os 9 slides foram calibrados para caber confortavelmente em tela de apresentação sem rolagem, adaptando-se responsivamente para tablet e mobile.

---

## 2. Mapa de Arquivos da Apresentação

| Arquivo | Função |
|---|---|
| `apresentacao/index.html` | Estrutura HTML5 semântica dos 9 slides, HUD superior, dock inferior (stepper hierárquico) e modal de visão geral (`O` / `G`). |
| `apresentacao/deck.css` | Tokens em 3 camadas, ambient stage contínuo (9 slides, faixa SVG `900%`, 4 orbs animados em GPU), layouts de todos os slides e responsividade. |
| `apresentacao/deck.js` | Motor de navegação (teclado `←`/`→`, `1`–`9`, `O`/`G`, `F`, `Home`/`End`, wheel inteligente, swipe touch, sincronização de hash `#slug` / `#3.1`, focus trap no modal e parallax sutil de ponteiro). |
| `apresentacao/assets/logo-rede.png` | Logo oficial da **Rede** recortado com fundo transparente para o tema escuro (`424×140`, gerado a partir de `assets/images/logo-redecard.png`). |
| `apresentacao/assets/logo-itau.png` | Logo oficial do **Itaú** recortado com fundo transparente mantendo as letras brancas internas intactas (`423×423`, gerado a partir de `assets/images/logo-itau-unibanco.png`). |
| `assets/images/jc-botelho.jpeg` | Retrato pessoal usado no Slide 02 (`Quem sou eu`). |

---

## 3. Estrutura Atual dos 9 Slides & Status

| # | Código | Slug (`#hash`) | Título | Status | Resumo do Conteúdo Atual |
|---|---|---|---|---|---|
| 1 | `01` | `#capa` | **JC** | ✅ Pronto | Esfera pulsante central com iniciais `JC` (inalterada). |
| 2 | `02` | `#quem-sou-eu` | **Quem sou eu** | ✅ Pronto | Foto `jc-botelho.jpeg`, nome `JC Botelho` e cargo (bloco *Essência* removido), **Idade: `34 anos`**, **Onde moro: `Miracatu & Osasco`** (*Divido a rotina entre o Vale do Ribeira e a Grande SP*), **Formação** (`MBA em Gestão de Tecnologia FIAP 2020–2021` + `Bacharelado Sistemas de Informação UNIP 2010–2015`) e **Hobbies** (escrita/literatura, cinema/roteiro/HQs, natureza & agro / sítio em Miracatu, tecnologia/IA). |
| 3 | `03` | `#trajetoria` | **Trajetória** | ✅ Pronto | Linha do tempo horizontal em 3 fases (com espinha vertical em mobile): **Escolas de Informática** (`2010–2015`, cursos livres), **Agências de Publicidade** (`2015–2018`) e **Itaú + Rede** (`2018–Atual`) em destaque com trilha explícita `Júnior → Pleno → Sênior → Coordenador`. |
| 4 | `3.1` | `#rede-itau` | **Rede + Itaú** | ✅ Pronto | Layout dual com **Rede** (`2018–2024`, *Canais Digitais*: Projeto Thundera, Relatório de Vendas/Recebimentos em AWS 2018, Login Rede on-prem→AWS, Site Institucional AEM→headless) e **Itaú** (`2024–Atual`, *Shared Experience PJ*: Convivência Rede no IBPJ, `WIP` Kit Mínimo do Login/CIAM PJ, `WIP` App Computador/chassi, Regulatórios CNPJ alfanumérico/PCI/vulnerabilidades). |
| 5 | `3.2` | `#rede-itau-resultados` | **Rede + Itaú · Resultados** | ✅ Pronto | Transição **in-place morph (`0px` de deslocamento estrutural)** a partir de `3.1` (`data-morph-group="rede-itau"`), animando apenas o badge `Resultados` e os blocos **Número + Onde foi o ganho** das 8 frentes: **Rede** (`+200%` velocidade de carregamento do canal, `D+1 · 08h` vendas disponíveis / `30s → 300ms` sumário atacado, `12s → 300ms` carregamento do login SharePoint → Cloud, `1,5MM` eficiência fim AEM → Contentstack/headless) e **Itaú** (`20% → 100%` de domiciliados para todos no IBPJ, `85%` usuários Rede com idEQ3, `90%` v0 esteira Windows funcional / `70%` v0 esteira macOS, `+20 APIs` CNPJ alpha / `+600 repos` GitLab → GitHub / `+100 paths` AR1344 Gov 2.0). |
| 6 | `3.3` | `#seguranca` | **Segurança** | ✅ Pronto | Destaque hero **`~5 anos`** em **Autenticação & Autorização nos Canais Digitais** (Rede e convergência com o banco) + 4 pilares: *Autenticação & Autorização*, *OTP Multicanal (WhatsApp & E-mail)* com tag `+10k · Rollout ativo`, *Permissionamento de Usuários* e *Identidade como Elo Estratégico*. |
| 7 | `04` | `#gestao-pessoas-influencia` | **Gestão, Pessoas e Influência** | ✅ Pronto | 3 cards de **Big Numbers** preenchidos: **`+80`** (*Pessoas sob Gestão*), **`+10`** (*Promoções · Desde 2022*) e **`+20`** (*Méritos*) + barra de 3 princípios (*Desenvolvimento Intencional*, *Autonomia com Responsabilidade*, *Influência Transversal*). |
| 8 | `05` | `#futuro` | **Futuro** | ✅ Pronto | Pergunta norteadora mais leve *"Como posso contribuir e evoluir na cadeira de Gerência?"*, tese principal conectando **Rede + Uma Só PJ**, 3 pilares (*Profundidade na Rede*, *Agenda Uma Só PJ*, *Conexão & Escala em Gestão*) + faixa compacta **Desafios no Radar** (*Curto × Longo Prazo*, *Alinhamento na Complexidade*, *Escalar Através de Líderes*). |
| 9 | `06` | `#obrigado` | **Obrigado** | ✅ Pronto | Encerramento simétrico com assinatura `João Claudio Botelho Rosa · JC` e botão `#restartDeckBtn` (`Voltar ao início`). |

---

## 4. Itens Pendentes para Preencher na Próxima Sessão

Quando retomar no outro computador, basta informar os itens abaixo (todos marcados com comentários `<!-- TODO: ... -->` e classes `.placeholder-tag` / `.is-placeholder-value` / `.is-placeholder-slot` em `apresentacao/index.html`):

### 4.1 Slide `3.1` — Rede + Itaú (`#rede-itau`) — ✅ Concluído
- Todas as 4 frentes da **Rede** e 4 frentes do **Itaú** (incluindo badges `WIP`) preenchidas e validadas com zero scroll em `1280×720` e `1440×900`.

### 4.2 Slide `3.2` — Rede + Itaú · Resultados (`#rede-itau-resultados`) — ✅ Concluído
- Reconstruído espelhando exatamente o layout dual de `3.1` com os resultados reais das 4 frentes da **Rede** e 4 frentes do **Itaú**; validado com zero scroll em `1280×720` e `1440×900`.

### 4.3 Slide `04` — Gestão, Pessoas e Influência (`#gestao-pessoas-influencia`) — ✅ Concluído
- Big numbers preenchidos (`+80` pessoas sob gestão, `+10` promoções desde 2022, `+20` méritos), todos os placeholders removidos e layout validado com zero scroll em `1280×720` e `1440×900`. Todos os 9 slides estão completos.

### 4.4 Revisões opcionais (se desejar ajustar depois)
- Confirmar se quer refinar **Onde moro** (`São Paulo, SP` → cidade/bairro específico) ou ajustar algum item da lista de **Hobbies** no Slide `02`.
- Confirmar se deseja incluir algum caso/número específico de **IAM** no Slide `3.3` (`Segurança`).
- Confirmar se o texto final da tese do Slide `05` (`Futuro`) está exatamente no tom desejado para a banca/entrevista de Gerência.

---

## 5. Como Retomar no Outro Computador (Passo a Passo)

1. **Atualizar o repositório e as skills:**
   ```bash
   git pull
   # macOS / Linux:
   "${SKILLS_REPO_PATH:-../skills}/bin/skills-sync" pull --project . --git-pull
   ```
2. **Abrir prévia local:**
   ```bash
   python3 -m http.server 8888
   # Acessar: http://localhost:8888/apresentacao/
   ```
3. **Prompt sugerido para continuar com a IA na outra máquina:**
   > *"Leia `docs/apresentacao-contexto.md` para retomar o contexto completo da página `/apresentacao`. Seguem os dados pendentes para preencher os slides 3.1 (Rede + Itaú), 3.2 (Resultados) e 04 (Gestão): [...]"*
4. **Antes de publicar em produção (quando tudo estiver finalizado e aprovado):**
   - Rodar `python3 compress_assets.py --in-place`
   - Validar visualmente em `1280×720`, `1440×900` e mobile
   - Fazer `git commit` + `git push`
   - Executar `./publish.sh` apenas quando quiser subir para S3 (`jcbotelho.com`) e invalidar o CloudFront (`EFTEVO3P436H1`).
