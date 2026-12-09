# Referência Prática: Padrões de Implementação Segura (AppSec / OWASP ASVS L2)

> Complemento técnico de [`SKILL.md`](../SKILL.md) com implementações prontas para uso e auditoria em Python/FastAPI, PHP e Web.

---

## 1. Validador Anti-SSRF Completo (IPv4, IPv6, IPv4-Mapped & Sem Redirects Cegos)

```python
import ipaddress
import socket
from urllib.parse import urlparse

import httpx

ALLOWED_SCHEMES = {"https"}
ALLOWED_PORTS = {443}
MAX_RESPONSE_BYTES = 5 * 1024 * 1024  # 5 MiB


def _is_forbidden_ip(ip_str: str) -> bool:
    ip = ipaddress.ip_address(ip_str)
    # Desembrulha IPv4-mapped IPv6 (ex: ::ffff:127.0.0.1 ou ::ffff:169.254.169.254)
    if isinstance(ip, ipaddress.IPv6Address) and ip.ipv4_mapped:
        ip = ip.ipv4_mapped
    return (
        ip.is_private
        or ip.is_loopback
        or ip.is_link_local
        or ip.is_multicast
        or ip.is_reserved
        or ip.is_unspecified
    )


def validate_safe_external_url(raw_url: str) -> str:
    parsed = urlparse(raw_url.strip())
    if parsed.scheme not in ALLOWED_SCHEMES:
        raise ValueError("Apenas URLs HTTPS são permitidas.")
    if not parsed.hostname:
        raise ValueError("Host inválido.")
    port = parsed.port or 443
    if port not in ALLOWED_PORTS:
        raise ValueError("Porta não permitida.")

    infos = socket.getaddrinfo(parsed.hostname, port, type=socket.SOCK_STREAM)
    if not infos:
        raise ValueError("Falha ao resolver DNS.")
    for _, _, _, _, sockaddr in infos:
        if _is_forbidden_ip(sockaddr[0]):
            raise ValueError("Destino bloqueado pela política anti-SSRF.")
    return raw_url


def safe_fetch(raw_url: str) -> bytes:
    url = validate_safe_external_url(raw_url)
    with httpx.Client(follow_redirects=False, timeout=3.0) as client:
        with client.stream("GET", url) as resp:
            resp.raise_for_status()
            buf = bytearray()
            for chunk in resp.iter_bytes():
                buf.extend(chunk)
                if len(buf) > MAX_RESPONSE_BYTES:
                    raise ValueError("Resposta excede o limite máximo permitido.")
            return bytes(buf)
```

---

## 2. Verificação de Webhook com HMAC (Tempo Constante) + Anti-Replay

```python
import hashlib
import hmac
import time


def verify_webhook_signature(
    raw_body: bytes,
    signature_header: str,
    timestamp_header: str,
    webhook_secret: str,
    tolerance_seconds: int = 300,
) -> bool:
    try:
        ts = int(timestamp_header)
    except (TypeError, ValueError):
        return False

    # Bloqueia replay attacks fora da janela de tolerância (padrão: 5 min)
    if abs(int(time.time()) - ts) > tolerance_seconds:
        return False

    signed_payload = f"{ts}.".encode("utf-8") + raw_body
    expected_sig = hmac.new(
        webhook_secret.encode("utf-8"),
        signed_payload,
        hashlib.sha256,
    ).hexdigest()

    return hmac.compare_digest(expected_sig, signature_header.strip())
```

---

## 3. Pipeline de Upload Seguro de Imagem (Magic Bytes + Limite + Strip EXIF + UUID)

```python
import io
import uuid
from PIL import Image

MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MiB
ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}


def sanitize_and_reencode_image(raw_bytes: bytes) -> tuple[str, bytes, str]:
    """Valida imagem real, remove EXIF/metadados (GPS/PII) e gera nome UUID."""
    if not raw_bytes or len(raw_bytes) > MAX_IMAGE_BYTES:
        raise ValueError("Arquivo vazio ou acima do limite permitido.")

    try:
        with Image.open(io.BytesIO(raw_bytes)) as img:
            img.verify()  # Valida integridade estrutural sem confiar na extensão
        with Image.open(io.BytesIO(raw_bytes)) as img:
            if img.format not in ALLOWED_FORMATS:
                raise ValueError("Formato de imagem não permitido.")
            # Converte e regrava em WebP limpo (elimina EXIF e payloads embutidos)
            clean = img.convert("RGB") if img.mode not in ("RGB", "RGBA") else img
            out = io.BytesIO()
            clean.save(out, format="WEBP", quality=85, method=4)
            filename = f"{uuid.uuid4().hex}.webp"
            return filename, out.getvalue(), "image/webp"
    except ValueError:
        raise
    except Exception as exc:
        raise ValueError("Arquivo inválido ou corrompido.") from exc
```

---

## 4. Contrato Seguro de JWT + Rotação de Refresh Token

1. **Access Token (JWT):**
   - Expiração curta (`15–30 min`), assinado com chave >= 256 bits (`HS256`) ou par assimétrico (`RS256`/`EdDSA`).
   - Sempre fixe `algorithms=["HS256"]` (ou `["RS256"]`), `issuer`, `audience` na decodificação.
   - Nunca coloque dados sensíveis (CPF, senha, segredos) no payload JWT (é apenas Base64URL, não cifrado!).
2. **Refresh Token (Opaco CSPRNG):**
   - Gerado com `secrets.token_urlsafe(48)` e salvo no banco **somente como hash SHA-256** (`token_hash`, `family_id`, `user_id`, `expires_at`, `revoked_at`).
   - A cada renovação: marque o token anterior como usado/revogado e emita um novo par na mesma `family_id`.
   - **Detecção de Reuso (Token Theft):** Se um refresh token já revogado for reapresentado, **revogue imediatamente toda a `family_id`** e registre evento de segurança crítico.
   - Em Web Apps, entregue refresh token em cookie `HttpOnly; Secure; SameSite=Strict; Path=/api/auth/refresh` (nunca em `localStorage`).

---

## 5. Mini-Checklist de Threat Modeling (STRIDE) para Features Críticas

Antes de codar autenticação, pagamentos, uploads, multitenancy ou integrações de IA, responda:

| Ameaça | Pergunta-Chave | Controle Obrigatório |
|---|---|---|
| **S — Spoofing** | Alguém pode se passar por outro usuário/serviço? | JWT com algoritmo fixo, MFA/Bcrypt, verificação HMAC em webhooks. |
| **T — Tampering** | Alguém pode alterar IDs, preços, papéis ou payloads? | `extra="forbid"`, cálculo de preço/totais no servidor, CSRF token, transações atômicas. |
| **R — Repudiation** | Conseguimos provar quem executou uma ação sensível? | Log de auditoria imutável (`actor_id`, ação, entidade, IP, timestamp). |
| **I — Info Disclosure** | Pode vazar dado de outro tenant, PII ou stack trace? | Filtro `tenant_id` no SQL, serializer de saída explícito, `DEBUG=False`, strip EXIF. |
| **D — Denial of Service** | Um cliente malicioso pode esgotar CPU/RAM/custo AWS? | Rate limiting WAF+app, limite de payload/upload, paginação limitada, timeout `<= 3s`. |
| **E — Elevation of Privilege** | Um membro comum pode acionar rota admin ou publicar sem permissão? | Deny-by-default + guard explícito de papel (BFLA) + posse do recurso (BOLA). |
