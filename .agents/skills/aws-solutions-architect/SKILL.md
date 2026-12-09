---
name: aws-solutions-architect
description: >-
  Use when designing, optimizing, or auditing AWS cloud infrastructure for Well-Architected,
  cost-frugal, serverless, high-performance architectures (CloudFront Cache Policies, S3 OAC,
  API Gateway HTTP v2, Lambda ARM64 concurrency/cold-start tuning, RDS MySQL pooling/DR,
  VPC private subnets & S3 Gateway Endpoint, Terraform/CDK IaC, IAM Zero Trust, FinOps, and local AWS emulation).
---

# ☁️ Skill: AWS Solutions Architect (Well-Architected, Frugal & Serverless Cloud)

> **Propósito:** Desenhar, otimizar e governar arquiteturas na Amazon Web Services (AWS) alinhadas aos **6 Pilares do AWS Well-Architected Framework** com foco implacável em **frugalidade de custos (FinOps)**, **cache agressivo na borda (<30ms TTFB)**, **escalabilidade elástica real (0 a milhões de requisições)**, **resiliência/DR** e **segurança Zero Trust**.
> **Contexto do Projeto:** Consulte `.agents/specs/core-architecture.md` e `.agents/ENTRYPOINT.md` do projeto atual para IDs de distribuição CloudFront, nomes de buckets S3, VPCs e scripts de deploy específicos.

---

## 🏛️ 1. Princípios de Arquitetura Cloud Frugal & Well-Architected

1. **True Serverless First (Pay-per-Use Real):**
   - Evite instâncias fixas (EC2) ociosas 24/7 quando a carga for stateless. Prefira **AWS Lambda (ARM64/Graviton)**, **S3** e **CloudFront** onde o custo escala para zero sem tráfego.
   - Quando EC2 for justificada (ex: SSR PHP sub-30ms), habilite OPcache/APCu e proteja a origem com CloudFront para absorver 95%+ das leituras.
2. **Custo Mínimo de Partida vs. Escala Sem Gargalos:**
   - **MVP / Partida:** Projete para operar no Free Tier ou `< $15/mês`.
   - **Escala:** Desacople desde o dia 1 — estáticos/SPAs no S3+OAC+CloudFront, compute stateless em Lambda ARM64, upload direto de mídia via **S3 Presigned URLs** e filas SQS para cargas assíncronas/IA.
3. **Topologia Multi-Bucket & Estratégia de Cache na Borda:**
   - Separe buckets por domínio de risco: **Frontend/SPA** (OAC), **Mídias Públicas** (OAC) e **Anexos Privados** (100% fechado, acesso somente via Presigned URLs `<= 15 min`).
   - **Cache-Control Disciplinado:** Assets com hash imutável usam `public, max-age=31536000, immutable`; `index.html` e manifestos usam `no-cache, no-store, must-revalidate`. Invalide caminhos cirúrgicos no CloudFront em mutações públicas.

---

## 📐 2. Topologia de Referência & Matriz FinOps

```mermaid
flowchart TD
    Client[Web / Mobile / Game Clients] --> WAF[AWS WAF - Rate Limit & Anti-DDoS]
    WAF --> CF[CloudFront CDN - Brotli + HTTP/3 + Security Headers]

    CF -->|Static / SPA| S3Static[S3 Static Bucket via OAC]
    CF -->|Public Media| S3Media[S3 Media Bucket via OAC]
    CF -->|/api/*| APIGW[API Gateway HTTP API v2]
    CF -.->|Optional SSR Origin| SSR[EC2 / Container SSR]

    subgraph "Serverless Compute & Async"
        APIGW --> Lambda[FastAPI + Mangum - Lambda ARM64]
        Lambda --> S3Private[S3 Private Bucket - Presigned URLs]
        Lambda -.-> SQS[SQS Queue + DLQ - Async / AI Jobs]
        SQS -.-> Worker[Lambda Worker ARM64]
    end

    subgraph "Data & Secrets (Private VPC)"
        Lambda --> SSM[SSM Parameter Store Standard]
        Lambda --> RDS[(RDS MySQL 8 db.t4g.micro / Aurora Serverless v2)]
        SSR -.-> RDS
    end
```

### 2.1 Trade-offs Técnicos & Financeiros

| Componente | Escolha Recomendada | Justificativa Técnica & FinOps |
|---|---|---|
| **CDN Global** | **CloudFront** (Brotli + HTTP/3) | 1 TB/mês Free Tier, TTFB < 30ms global, absorve >95% das leituras. |
| **Frontend & Assets** | **S3 + OAC** (Origin Access Control) | `< $0.50/mês`, zero servidores web; buckets fechados ao público direto. |
| **API Gateway** | **HTTP API (v2)** | ~70% mais barato que REST API v1 (`$1.00/M` vs `$3.50/M`), JWT authorizer nativo. |
| **Compute** | **AWS Lambda (ARM64 / Graviton)** | ~20% mais barato e ~19% mais rápido que x86; cobra por milissegundo. |
| **Uploads** | **S3 Pre-signed URLs** | Zero consumo de RAM/CPU/tempo de execução da Lambda ou EC2. |
| **Banco Relacional** | **RDS MySQL `db.t4g.micro`** / Aurora v2 | Graviton eficiente em VPC privada; atenção a limite de conexões sob picos de Lambda. |
| **Segredos** | **SSM Parameter Store (Standard)** | Gratuito para parâmetros padrão (evita `$0.40/segredo/mês` do Secrets Manager). |

---

## ⚡ 3. Tuning de Lambda, Conexões RDS & Resiliência (DR)

1. **Otimização de Lambda (Cold Start, Memória & Runaway Cost):**
   - Defina `timeout` realista (ex: `10–15s` para APIs HTTP, nunca 15 min em rotas síncronas) e `memory_size` calibrado (`256–512 MB` frequentemente é mais rápido e barato que `128 MB` por dar mais vCPU).
   - Configure **Reserved Concurrency** para evitar que um loop infinito ou DDoS multiplique execuções e estoure a fatura ou derrube o RDS.
   - Reutilize clientes SDK e pools fora do handler (escopo de módulo) para aproveitar execuções quentes.
   - Em filas assíncronas (SQS), sempre associe uma **Dead-Letter Queue (DLQ)** com `maxReceiveCount` explícito.
2. **Proteção de Conexões do Banco sob Picos Serverless:**
   - Instâncias pequenas (`db.t4g.micro`) têm limite baixo de `max_connections` (~60–150). Feche conexões com context managers seguros, mantenha transações curtas e, ao escalar concorrência de Lambdas, adote **RDS Proxy** ou pooling adequado.
3. **Backup, Disaster Recovery (RPO/RTO) & IaC:**
   - Ative **backups automáticos do RDS** (retenção >= 7 dias, janela fora de pico, PITR) e **S3 Versioning** em buckets críticos.
   - Toda infraestrutura deve ser versionada em **Terraform ou AWS CDK** com tags padrão (`Project`, `Environment`, `ManagedBy`) e `prevent_destroy = true` em recursos de dados.

---

## 🔒 4. Segurança Cloud, IAM & Rede Econômica (Zero Trust)

1. **IAM Privilégio Mínimo:** Permissões cirúrgicas nos ARNs exatos (`s3:PutObject`/`GetObject` no bucket específico, `cloudfront:CreateInvalidation` na distribuição exata, `ssm:GetParameter` no prefixo do projeto). Proibido `AdministratorAccess`/`PowerUserAccess` em roles de aplicação.
2. **VPC Privada sem NAT Gateway Caro:**
   - RDS sempre em subnets privadas (`PubliclyAccessible = false`) com Security Group aceitando porta `3306` apenas dos SGs de aplicação.
   - Use **VPC Gateway Endpoints gratuitos** para **S3** e **DynamoDB**, evitando os `~$32/mês` de NAT Gateway.
3. **Borda Segura:** **AWS Shield Standard** (gratuito) + **AWS WAF** com regras gerenciadas + Rate Limiting em rotas sensíveis + CloudFront Response Headers Policy (HSTS, CSP, nosniff, XFO).

---

## 💰 5. FinOps, Alarmes & Simulação Local

1. **Alarmes de Billing (CloudWatch `EstimatedCharges` -> SNS) + AWS Budgets:**
   - Alarme 1: **$5–$10 USD** (anomalia precoce), Alarme 2: **$15–$25 USD** (teto previsto), Alarme 3: **$50 USD** (investigação urgente).
2. **Lifecycle & Retenção:**
   - S3 mídias antigas → `Intelligent-Tiering` / `Standard-IA` (30d); `/temp/` → expiração (7d); logs de acesso → expiração (30–90d).
   - **CloudWatch Log Groups:** retenção explícita de **7 a 14 dias** em 100% das Lambdas.
3. **Emulação Local & Governança de Deploy:**
   - Simule S3/SSM/SQS localmente com **LocalStack**, **Flocci AWS** ou Docker (custo zero em dev).
   - **Deploy em produção apenas sob demanda expressa do usuário**, após validação local completa.

---

## 📋 6. Checklist de Arquitetura AWS

- [ ] CloudFront + OAC protegendo buckets S3 privados e políticas de `Cache-Control` corretas?
- [ ] Lambda em `arm64`, com `timeout`, memória e `reserved_concurrency` calibrados?
- [ ] Uploads pesados usando S3 Pre-signed URLs com validação de MIME?
- [ ] RDS em subnet privada (`PubliclyAccessible = false`), backups automáticos ativos e `prevent_destroy` no IaC?
- [ ] VPC Gateway Endpoint gratuito para S3 (evitando NAT Gateway desnecessário)?
- [ ] IAM restrito aos ARNs mínimos e zero segredos hardcoded (SSM/env)?
- [ ] Retenção CloudWatch Logs (7–14d), Lifecycle S3 e alarmes de billing ativos?
- [ ] Mutações públicas invalidam caminhos cirúrgicos no CloudFront?
