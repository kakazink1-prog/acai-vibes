/* ==========================================================================
   AÇAÍ VIBES — configuração central
   Edite apenas este arquivo para ligar o site à operação real.
   ========================================================================== */

/**
 * WHATSAPP_NUMBER
 * Telefone da loja que recebe os pedidos, no formato internacional, só dígitos.
 * Exemplo: "5511999999999" (55 = Brasil, 11 = DDD, depois o número).
 * Enquanto estiver vazio, o checkout mostra o aviso "WhatsApp ainda não configurado".
 */
const WHATSAPP_NUMBER = "5565999792261";

/**
 * LOCATION_URL
 * Link do Google Maps (ou similar) da loja. Vazio = botão mostra aviso demonstrativo.
 */
const LOCATION_URL = "";

/** Taxa de entrega demonstrativa (R$) cobrada apenas no delivery. */
const DELIVERY_FEE = 5;

/** Redes sociais: preencha as URLs reais quando existirem. Vazio = aviso demonstrativo. */
const SOCIAL_LINKS = { instagram: "", tiktok: "", facebook: "", youtube: "" };

/**
 * API_BASE
 * URL do back-end que recalcula e valida o pedido (ver server/server.js e SECURITY.md).
 * Vazio = site 100% estático: o total é só uma prévia calculada no navegador.
 * Exemplo: "https://api.seudominio.com.br"
 */
const API_BASE = "";
