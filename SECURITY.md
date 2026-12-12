# Segurança — Açaí Vibes

O site é estático (HTML/CSS/JS, **zero dependências**), sem login, sem painel admin e sem banco de dados.
O pedido final vai por WhatsApp. Por isso, a superfície de ataque real é: preço adulterado, XSS, abuso do
formulário e configuração de hospedagem. Abaixo, o que já está no código e o que depende da sua infraestrutura.

## Já feito no código (front-end)

| Risco | Mitigação | Onde |
|---|---|---|
| Preço/carrinho adulterado no navegador | `localStorage` guarda só `{id, qty, build}`. Preço, nome e adicionais são **recalculados do catálogo** a cada leitura; ids inexistentes são descartados; quantidade limitada a 1–20; no máximo 30 linhas | `js/pricing.js`, `js/cart.js` |
| XSS | Nenhum dado digitado entra no DOM como HTML (`textContent`/`esc()`); sem `eval`, `new Function` ou `document.write`; sem `onclick=`/`onerror=` inline; parâmetro `?cat=` validado contra lista fixa | `js/*.js` |
| Injeção na mensagem do WhatsApp | Texto normalizado: remove controles, bidi/zero-width, `* _ ~ \` < > \`, colapsa espaços, limita tamanho (nome 60, rua 100, bairro 60, obs. 300). Whitelist para forma de pagamento e tipo de entrega | `cleanText`, `validateOrder` |
| Script/estilo de terceiros | CSP por `<meta>`: `script-src 'self'`, sem `unsafe-inline` em scripts; `object-src 'none'`; `base-uri 'self'` | `index.html` |
| `window.open` com `opener` | Link do WhatsApp aberto por `<a target=_blank rel="noopener noreferrer">` | `#openWa` |
| Segredos no bundle | Não há chaves/tokens no front. O número do WhatsApp é público por natureza | — |

## Servidor de referência (`server/server.js`, Node 18+, sem dependências)

Rode com `NODE_ENV=production node server/server.js` (variáveis em `.env.example`; **nunca** versione `.env`).

- **Preço oficial no servidor:** `POST /api/order` recebe só ids, quantidades, dados do cliente; ignora qualquer
  preço/nome enviado; recalcula com o mesmo catálogo (`js/data.js`) e devolve `total` e a `message` canônica.
  Rejeita `qty <= 0`, `NaN`, não inteiro, `> 20`, ids desconhecidos, montagem inválida, > 30 linhas.
- **Rate limit** por IP (padrão 10 pedidos/min, `RATE_MAX`), resposta `429` + `Retry-After`.
- **CORS restritivo:** só origens em `ALLOWED_ORIGINS` (ou a própria origem). Nunca `*`. Sem cookies (`credentials: omit`) → sem CSRF.
- Corpo máximo 16 KB, exige `Content-Type: application/json`.
- **Estáticos em whitelist** (`index.html`, `css/`, `js/`, `assets/`); bloqueia dotfiles, `..`, `server/`, `.env`.
- **Cabeçalhos:** CSP (inclui `frame-ancestors 'none'`), `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`,
  `Permissions-Policy`, COOP/CORP e `Strict-Transport-Security` (em produção, atrás de HTTPS).

Para o site chamar o servidor, preencha `API_BASE` em `js/config.js`. Se a API estiver em **outro domínio**, inclua
esse domínio em `connect-src` da CSP (meta em `index.html`, `_headers` e `server/server.js`) e em `ALLOWED_ORIGINS`.
Sem `API_BASE`, o total exibido é **apenas prévia** calculada no navegador.

## Exige configuração na sua hospedagem (não dá para resolver só no código)

1. **HTTPS obrigatório** + HSTS (`_headers` pronto para Netlify/Cloudflare Pages; replique em Nginx/Apache/Vercel).
2. **`frame-ancestors`/`X-Frame-Options`** só valem como **cabeçalho HTTP** (não funcionam em `<meta>`): use `_headers` ou o servidor Node.
3. **Hospedagem estática pura** (sem o servidor Node): preço **não** é validado no servidor; o fluxo continua sendo
   "mensagem para o WhatsApp", e quem atende deve conferir o total. Para blindagem real, publique o `server/` (ou porte
   `js/pricing.js` para o seu back-end) e preencha `API_BASE`.
4. **Atrás de proxy/CDN:** defina `TRUST_PROXY=1` para o rate limit enxergar o IP real; sem isso, todos parecem o mesmo IP.
5. **Rate limit em escala/WAF:** o limite em memória vale para 1 instância. Com várias, use Redis ou o WAF da CDN.
6. **Dependências:** o projeto não usa pacotes npm. Se adicionar algum, rode `npm audit` e mantenha atualizado.
7. **Login/admin/banco:** não existem aqui. Se vierem a existir: autorização no servidor em toda rota, hash Argon2id/bcrypt,
   cookies `HttpOnly; Secure; SameSite=Lax`, consultas parametrizadas.
