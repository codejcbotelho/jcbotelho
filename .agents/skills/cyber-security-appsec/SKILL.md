---
name: cyber-security-appsec
description: >-
  Use when designing, building, or auditing application and API security controls:
  Zero Trust, STRIDE threat modeling, OWASP Top 10 (2021) + API Security Top 10 (2023)
  + ASVS L2, BOLA/IDOR/BFLA/BOPLA authorization, Argon2id/Bcrypt/AEAD crypto, JWT
  refresh rotation, SQLi/XSS/CSRF/SSRF/Prompt Injection defense, strict CORS/CSP/cookies,
  safe file uploads, race-condition/TOCTOU prevention, LGPD/GDPR privacy, and SCA/secrets audits.
---

# 🛡️ Skill: Cyber Security & Application Security (AppSec)

> **Propósito:** Blindar confidencialidade, integridade, disponibilidade e privacidade de aplicações Web, Mobile, APIs e pipelines de IA seguindo padrões de mercado (**OWASP Top 10**, **OWASP API Security Top 10**, **OWASP ASVS Level 2**, **NIST SP 800-63B** e **LGPD/GDPR**), eliminando vulnerabilidades por design (*Secure by Default*).
> **Contexto do Projeto:** Consulte `.agents/rules/` do projeto atual para regras específicas de RBAC, isolamento de tenant (`contaId`), buckets privados e serviços de auditoria.
> **Referência Prática de Implementação:** Veja [references/security-patterns.md](./references/security-patterns.md) para códigos prontos de defesa contra SSRF/DNS rebinding, rotação de JWT/Refresh Tokens, verificação HMAC de webhooks com anti-replay, upload seguro com strip de EXIF e checklist STRIDE.

---

## 🏛️ 1. Princípios Arquiteturais de Segurança (Invioláveis)

1. **Zero Trust & Deny-by-Default:** Toda rota ou operação exige política explícita de autenticação e autorização. Rotas públicas devem ser explicitamente listadas em allowlist (nunca dependa de "lembrar de adicionar o middleware").
2. **Fail-Closed (Falhar Fechado):** Se uma validação de JWT, permissão RBAC, assinatura de webhook ou verificação de tenant lançar exceção ou retornar estado inesperado, **bloqueie imediatamente** (`401`/`403`) — jamais prossiga por fallback silencioso.
3. **Defense in Depth (Defesa em Camadas):** Validação no frontend é apenas UX. O backend valida schema, autenticação, posse/tenant, SQL parametrizado, constraints no banco e rate limiting na borda (WAF).
4. **Privilégio Mínimo (Least Privilege):** O usuário de banco da aplicação possui apenas DML (`SELECT/INSERT/UPDATE/DELETE`, sem `DROP`/`GRANT`/`SUPER`). Roles IAM limitadas aos ARNs exatos.
5. **Modelagem de Ameaças Rápida (STRIDE):** Antes de implementar fluxos críticos (auth, pagamentos, multitenancy, uploads, webhooks, agentes/LLMs), avalie: **S**poofing, **T**ampering, **R**epudiation, **I**nformation Disclosure, **D**enial of Service e **E**levation of Privilege.

---

## 🛑 2. OWASP Top 10 + API Security Top 10 (Controles Obrigatórios)

### A01 / API1 / API3 / API5 — Controle de Acesso (BOLA/IDOR, BFLA & Mass Assignment)
- **BOLA / IDOR (Isolamento na Camada de Dados):** Nunca confie em IDs da URL, query string ou JSON sem validar posse e tenant no servidor — incorpore `owner_id` / `tenant_id` diretamente no `WHERE`:
  ```sql
  SELECT id, title FROM records WHERE id = %s AND tenant_id = %s LIMIT 1;
  ```
- **BFLA (Broken Function Level Authorization):** Proteja toda rota administrativa/moderadora com guards explícitos de papel (`require_admin`, `require_moderator`). Separe permissões de rascunho/edição das permissões de publicação ou exclusão.
- **BOPLA / Mass Assignment:** Use schemas estritos de entrada (`extra="forbid"` no Pydantic / DTOs explícitos) e serializers explícitos de saída — **nunca** faça bind direto de JSON no modelo de banco nem retorne linhas cruas (`SELECT *`) contendo `senha`, tokens internos ou PII de terceiros.

### A02 — Criptografia & Gestão de Segredos (NIST SP 800-63B)
- **Hashing de Senhas:** Use **Argon2id** (preferencial: memória >= 19 MiB, iterações >= 2) ou **Bcrypt** (`cost >= 12`, atento ao limite de 72 bytes). Proibido MD5, SHA-1 ou SHA-256 para senhas (contas legadas devem fazer upgrade transparente no primeiro login válido).
- **Criptografia em Repouso (AEAD):** Para tokens OAuth/refresh ou segredos salvos no banco, use estritamente cifras autenticadas (**AES-256-GCM**, **ChaCha20-Poly1305** ou **Fernet**) com nonces únicos gerados por CSPRNG. Nunca use ECB ou CBC sem MAC.
- **Comparação em Tempo Constante:** Sempre compare tokens, API keys, CSRF e assinaturas HMAC com `hmac.compare_digest()` (Python), `hash_equals()` (PHP) ou `crypto.timingSafeEqual()` (Node) para neutralizar **timing attacks**.
- **CSPRNG Obrigatório:** Gere tokens/chaves com `secrets.token_urlsafe(32)`, `random_bytes(32)` ou `crypto.randomBytes(32)` — **jamais** `Math.random()`, `random.random()` ou `uniqid()`.
- **Tráfego & Segredos:** Force HTTPS (TLS 1.2/1.3 + HSTS). Segredos nunca entram em Git, `.env` versionado, camadas Docker ou bundles frontend — use SSM Parameter Store / Secrets Manager / variáveis de ambiente injetadas em runtime.

### A03 — Defesa Contra Injeções (SQLi, XSS, Command, Path Traversal & Prompt Injection)
- **SQL Injection:** 100% Prepared Statements parametrizados (`PDO::ATTR_EMULATE_PREPARES => false`; tuplas no `cursor.execute(sql, (...))`). Para identificadores dinâmicos que não aceitam bind (`ORDER BY`, nome de coluna), valide contra uma **allowlist explícita** no servidor.
- **XSS (Reflected, Stored & DOM):** Escape sensível ao contexto (HTML, atributo, JS, URL — bloqueie esquemas `javascript:` e `data:` em links/redirects). Rich-text HTML deve passar por sanitizador allowlist robusto (`DOMPurify`, `nh3`/`bleach`) somado a **CSP rígida** (sem `'unsafe-inline'`/`'unsafe-eval'` sempre que viável; use nonces).
- **Command Injection:** Nunca use `shell=True`, `exec()` ou interpolação em shell; passe listas de argumentos validadas.
- **Path Traversal & Zip Slip:** Nunca concatene nomes enviados pelo usuário em caminhos de disco; resolva com `Path.resolve()` e valide `target.is_relative_to(base_dir)` (ou prefira nomes aleatórios UUID).
- **Segurança em IA / LLMs (OWASP LLM Top 10):** Trate toda entrada e saída de LLM como **não confiável**. Separe prompt de sistema de dados do usuário, valide toda chamada de ferramenta contra RBAC/allowlist (nunca execute SQL/shell gerado diretamente por modelo sem validação) e filtre PII/segredos antes de enviar a provedores externos.

### A04 / API4 / API6 — Design Seguro, Race Conditions, Rate Limiting & Privacidade (LGPD/GDPR)
- **Prevenção de TOCTOU & Race Conditions:** Operações críticas (saldo financeiro, estoque, cupons, votos únicos) devem usar transações atômicas com constraint `UNIQUE`, `UPDATE ... WHERE saldo >= :valor` ou `SELECT ... FOR UPDATE`. Em APIs de pagamento/mutação crítica, exija **Idempotency-Key**.
- **Rate Limiting & Consumo de Recursos (API4):** Aplique limites em camadas (WAF por IP + aplicação por conta/chave) em `/login`, `/cadastro`, `/esqueci-senha`, endpoints de IA e buscas pesadas. Imponha limites máximos de paginação (`limit <= 100`) e tamanho de payload HTTP.
- **Privacidade & Enumeração:** Respostas de login e recuperação de senha devem ser opacas (`"Credenciais inválidas"`) com tempo de resposta uniforme. Respeite flags de anonimato (`is_anonimo = 1` jamais serializa `autor_id`/nome/avatar) e pratique minimização de dados (LGPD/GDPR).

### A05 — Hardening, CORS, Cookies, CSRF & Cabeçalhos HTTP
- **CORS Estrito:** Declare allowlist explícita de origens confiáveis. **Nunca** combine `Access-Control-Allow-Origin: *` com `Access-Control-Allow-Credentials: true`, nem reflita cegamente o header `Origin` recebido.
- **Cookies Seguros:** Cookies de sessão/auth DEVEM usar `HttpOnly; Secure; SameSite=Lax` (ou `Strict` em áreas administrativas) e prefixo `__Host-` quando possível.
- **Proteção Anti-CSRF:** Toda mutação autenticada por cookie (`POST`/`PUT`/`PATCH`/`DELETE`) deve combinar `SameSite` + token anti-CSRF validado em tempo constante (`hash_equals`/`compare_digest`).
- **Cabeçalhos HTTP Obrigatórios (Web, API & CDN):**
  ```http
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
  Cross-Origin-Opener-Policy: same-origin
  Content-Security-Policy: default-src 'self'; base-uri 'self'; frame-ancestors 'none'; object-src 'none'; img-src 'self' data: https:; script-src 'self';
  ```
- **Produção Hardened:** `DEBUG=False`, zero stack traces em respostas HTTP (`500` retorna apenas `correlation_id`), desative docs interativos (`/docs`, `/redoc`) em produção ou restrinja por autenticação.

### A06 — Supply Chain & Vulnerabilidades em Dependências (SCA)
- Mantenha lockfiles versionados (`package-lock.json`, `composer.lock`, `requirements.txt` com versões fixadas) e zero CVEs de severidade Alta/Crítica.
- Use Subresource Integrity (`integrity="sha384-..." crossorigin="anonymous"`) ao carregar scripts de CDNs externos.
- Execute auditorias de dependências e varredura de segredos antes de releases:
  ```bash
  pip-audit --requirement requirements.txt
  npm audit --audit-level=high
  composer audit
  ```

### A07 — Autenticação, Sessões, JWT & Webhooks
- **JWT Seguro:** Fixe explicitamente o algoritmo esperado na verificação (`algorithms=["HS256"]` ou `["RS256"]` — jamais aceite `none` ou confusão `RS256 -> HS256`). Valide sempre `exp`, `iss`, `aud` e `nbf`.
- **Access + Refresh Token Rotation:** Access tokens curtos (**15–60 min**); refresh tokens armazenados como **hash SHA-256** no banco, com **rotação a cada uso** e revogação de toda a família se houver detecção de reuso (*token theft detection*). Revogue sessões/tokens ao alterar senha ou desativar conta.
- **Sessões & Reset de Senha:** Regenere ID de sessão no login (`session_regenerate_id(true)`). Tokens de recuperação de senha devem ser CSPRNG de uso único, salvos como hash no banco com TTL curto (`<= 15–30 min`).
- **Webhooks Externos (Stripe, WhatsApp, GitHub):** Valide obrigatoriamente a assinatura HMAC em tempo constante **sobre o corpo bruto (`raw body`)** + janela de timestamp (`<= 5 min`) para bloquear **replay attacks**.

### A08 — Integridade de Dados & Pipeline de Upload Seguro
1. **Limite de Tamanho Prévio:** Valide `Content-Length` / stream antes de carregar o arquivo inteiro na memória (evita DoS de RAM).
2. **Validação de Magic Bytes / MIME Real:** Inspecione os bytes reais (`finfo_file` em PHP, Pillow/`filetype` em Python) — nunca confie na extensão nem no header `Content-Type`.
3. **Re-encoding & Sanitização:** Reprocesse imagens para WebP/JPEG/PNG via Pillow/Sharp para **remover metadados EXIF (GPS/PII)** e neutralizar payloads poliglotas. **Bloqueie uploads de `.svg`** de usuários (SVG executa `<script>` XSS) ou sirva exclusivamente em domínio isolado com `Content-Disposition: attachment`.
4. **Nome Aleatório & Isolamento:** Renomeie com UUID/CSPRNG (`uuid4()` / `random_bytes(16)`), armazene anexos privados em bucket fechado e entregue apenas via **Presigned URLs** curtas (`<= 15 min`).

### A09 — Logging de Segurança, Auditoria & Monitoramento
- Registre em log estruturado (JSON com `request_id`, `actor_id`, `action`, `resource`, `outcome`, `ip`): falhas de login, bloqueios de rate limit, `403 Forbidden`, trocas de senha/permissão, exclusões e falhas de assinatura de webhook.
- **Redação Estrita:** Jamais logue senhas, headers `Authorization`, cookies, API keys ou PII sensível. Escape quebras de linha (`\r`, `\n`) em inputs logados para prevenir **Log Injection (CRLF)**.

### A10 — Defesa Completa Contra SSRF (Incluindo DNS Rebinding)
Ao requisitar URLs informadas por usuários (previews, importação de mídia, webhooks de saída):
1. Permita apenas esquema `https://` (ou `http://` apenas se estritamente necessário) e portas `80`/`443`.
2. Resolva o DNS e valide **todos os IPs retornados** contra: loopback (`127.0.0.0/8`, `::1`), RFC 1918 (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), link-local / Cloud Metadata IMDS (`169.254.0.0/16`, `fe80::/10`, `fd00::/8`), CGNAT (`100.64.0.0/10`) e endereços IPv4-mapeados em IPv6 (`::ffff:127.0.0.1`).
3. **Bloqueie redirects automáticos** (ou revalide cada salto) e aplique timeout curto (`<= 3s`) + limite máximo de bytes lidos.

---

## 📋 3. Checklist Profissional de Segurança Pré-Commit / PR

- [ ] **Acesso & Tenant (A01):** Autenticação obrigatória por padrão (*deny-by-default*), posse/tenant validados no SQL/servidor e `extra="forbid"` contra mass assignment?
- [ ] **Cripto & Segredos (A02):** Argon2id/Bcrypt (`>=12`), AEAD para segredos em repouso, comparações em tempo constante, CSPRNG e zero segredos hardcoded?
- [ ] **Injeções (A03):** 100% Prepared Statements, allowlist em ordenações dinâmicas, output encoding/sanitização XSS e zero `shell=True`?
- [ ] **Design & Concorrência (A04):** Rate limiting em rotas sensíveis, transações atômicas/idempotência contra race conditions e respostas opacas contra enumeração?
- [ ] **HTTP & Sessão (A05/A07):** CORS sem wildcard com credenciais, cookies `HttpOnly; Secure; SameSite`, headers CSP/HSTS/nosniff/DENY, JWT com algoritmo fixo + expiração curta e webhooks com HMAC + anti-replay?
- [ ] **Uploads & SSRF (A08/A10):** Magic bytes + limite de tamanho + re-encoding (strip EXIF) + UUID; URLs remotas validando IPs privados/IMDSv2 sem redirects cegos?
- [ ] **Dependências & Logs (A06/A09):** Auditoria SCA limpa (`npm audit`/`pip-audit`/`composer audit`) e logs de auditoria estruturados sem credenciais/PII?
