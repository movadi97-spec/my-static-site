const OWNER = "movadi97-spec";
const REPO = "my-static-site";
const BRANCH = "main";
const FILE_PATH = "Data/contenido_mision.json";
const ALLOWED_ORIGIN = "https://movadi97-spec.github.io";
const MAX_BODY_BYTES = 1_000_000;

class HttpError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

function jsonResponse(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...headers,
    },
  });
}

function corsHeaders(origin) {
  if (origin !== ALLOWED_ORIGIN) return {};
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Max-Age": "600",
    Vary: "Origin",
  };
}

function base64url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

function decodeBase64url(value) {
  const normalized = value.replaceAll("-", "+").replaceAll("_", "/");
  return Uint8Array.from(atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=")), (c) => c.charCodeAt(0));
}

function randomToken(length = 32) {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return base64url(bytes);
}

function parseCookies(request) {
  return Object.fromEntries(
    (request.headers.get("Cookie") || "")
      .split(";")
      .map((part) => part.trim().split("="))
      .filter(([name, value]) => name && value)
      .map(([name, ...value]) => [name, value.join("=")]),
  );
}

function allowedReturnUrl(value) {
  const url = new URL(value);
  const allowedPaths = ["/my-static-site/config/", "/my-static-site/config/index.html"];
  if (url.origin !== ALLOWED_ORIGIN || !allowedPaths.includes(url.pathname)) {
    throw new HttpError("URL de retorno no permitida", 400);
  }
  url.hash = "";
  return url;
}

async function encryptionKey(secret) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret));
  return crypto.subtle.importKey("raw", digest, "AES-GCM", false, ["encrypt", "decrypt"]);
}

async function sealSession(session, secret) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await encryptionKey(secret);
  const plaintext = new TextEncoder().encode(JSON.stringify(session));
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plaintext);
  return `${base64url(iv)}.${base64url(new Uint8Array(ciphertext))}`;
}

async function openSession(ticket, secret) {
  const [encodedIv, encodedCiphertext, extra] = ticket.split(".");
  if (!encodedIv || !encodedCiphertext || extra) throw new HttpError("Sesión inválida", 401);
  const key = await encryptionKey(secret);
  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: decodeBase64url(encodedIv) },
    key,
    decodeBase64url(encodedCiphertext),
  );
  const session = JSON.parse(new TextDecoder().decode(plaintext));
  if (!session.token || !Number.isInteger(session.exp) || session.exp <= Date.now()) {
    throw new HttpError("Sesión vencida", 401);
  }
  return session;
}

async function githubRequest(path, token, options = {}) {
  const response = await fetch(`https://api.github.com${path}`, {
    ...options,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });
  const text = await response.text();
  let body;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = null;
  }
  if (!response.ok) {
    throw new HttpError(`GitHub respondió HTTP ${response.status}`, 502);
  }
  return body;
}

async function appJwt(env) {
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(new TextEncoder().encode(JSON.stringify({ alg: "RS256", typ: "JWT" })));
  const payload = base64url(new TextEncoder().encode(JSON.stringify({
    iat: now - 60,
    exp: now + 540,
    iss: env.GITHUB_APP_ID,
  })));
  const unsigned = `${header}.${payload}`;
  const pem = env.GITHUB_APP_PRIVATE_KEY.replace(/\\n/g, "\n");
  const der = decodeBase64url(pem.replace(/-----[^-]+-----/g, "").replace(/\s/g, "").replaceAll("+", "-").replaceAll("/", "_"));
  const key = await crypto.subtle.importKey(
    "pkcs8",
    der,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(unsigned));
  return `${unsigned}.${base64url(new Uint8Array(signature))}`;
}

async function authorize(request, env) {
  const url = new URL(request.url);
  const returnUrl = allowedReturnUrl(url.searchParams.get("return") || "");
  const state = `${randomToken(24)}.${base64url(new TextEncoder().encode(returnUrl.toString()))}`;
  const callbackUrl = `${url.origin}/?action=callback`;
  const authorizeUrl = new URL("https://github.com/login/oauth/authorize");
  authorizeUrl.searchParams.set("client_id", env.GITHUB_APP_CLIENT_ID);
  authorizeUrl.searchParams.set("redirect_uri", callbackUrl);
  authorizeUrl.searchParams.set("state", state);
  return new Response(null, {
    status: 302,
    headers: {
      Location: authorizeUrl.toString(),
      "Cache-Control": "no-store",
      "Set-Cookie": `__Host-campaign_oauth_state=${state}; Path=/; Max-Age=600; Secure; HttpOnly; SameSite=Lax`,
    },
  });
}

async function callback(request, env) {
  const url = new URL(request.url);
  const state = url.searchParams.get("state") || "";
  const cookieState = parseCookies(request).__Host-campaign_oauth_state || "";
  if (!state || state !== cookieState) throw new HttpError("Estado OAuth no válido o vencido", 401);
  const returnUrl = allowedReturnUrl(new TextDecoder().decode(decodeBase64url(state.split(".")[1] || "")));
  const code = url.searchParams.get("code");
  if (!code) throw new HttpError("GitHub no devolvió el código OAuth", 401);

  const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: env.GITHUB_APP_CLIENT_ID,
      client_secret: env.GITHUB_APP_CLIENT_SECRET,
      code,
      redirect_uri: `${url.origin}/?action=callback`,
    }),
  });
  const tokenBody = await tokenResponse.json();
  if (!tokenResponse.ok || !tokenBody.access_token) {
    throw new HttpError("No se pudo completar OAuth con GitHub", 502);
  }

  const repo = await githubRequest(`/repos/${OWNER}/${REPO}`, tokenBody.access_token);
  if (!repo.permissions?.push && !repo.permissions?.maintain && !repo.permissions?.admin) {
    throw new HttpError("La cuenta de GitHub no tiene permiso de escritura en el repositorio", 403);
  }
  const ticket = await sealSession({
    token: tokenBody.access_token,
    exp: Date.now() + 60 * 60 * 1000,
  }, env.SESSION_SECRET);
  returnUrl.hash = new URLSearchParams({ campaign_session: ticket }).toString();
  return new Response(null, {
    status: 302,
    headers: {
      Location: returnUrl.toString(),
      "Cache-Control": "no-store",
      "Set-Cookie": "__Host-campaign_oauth_state=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Lax",
    },
  });
}

function validateCampaign(campaign) {
  if (!campaign || typeof campaign !== "object" || Array.isArray(campaign)) {
    throw new HttpError("La campaña debe ser un objeto JSON", 400);
  }
  if (!campaign.meta || typeof campaign.meta !== "object" || !Array.isArray(campaign.meta.capillas)) {
    throw new HttpError("La campaña no contiene meta.capillas", 400);
  }
  for (const key of [
    "esquemaPuertaAPuerta",
    "rutinaDiaria",
    "distribucionDias",
    "comisiones",
    "cronogramaPrevio",
    "modulosGuia",
    "situacionesVisita",
    "ritosLiturgia",
    "cancionero",
    "faqFe",
  ]) {
    if (!Array.isArray(campaign[key])) throw new HttpError(`Falta la lista ${key}`, 400);
  }
}

async function dispatchCampaign(request, env, origin) {
  if (origin !== ALLOWED_ORIGIN) return jsonResponse({ error: "Origen no permitido" }, 403);
  if (Number(request.headers.get("Content-Length") || 0) > MAX_BODY_BYTES) {
    return jsonResponse({ error: "Solicitud demasiado grande" }, 413, corsHeaders(origin));
  }
  const authorization = request.headers.get("Authorization") || "";
  const ticket = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!ticket) return jsonResponse({ error: "Se requiere una sesión de GitHub" }, 401, corsHeaders(origin));
  const rawBody = await request.text();
  if (new TextEncoder().encode(rawBody).length > MAX_BODY_BYTES) {
    return jsonResponse({ error: "Solicitud demasiado grande" }, 413, corsHeaders(origin));
  }

  let payload;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return jsonResponse({ error: "JSON inválido" }, 400, corsHeaders(origin));
  }
  if (payload.owner !== OWNER || payload.repo !== REPO || payload.branch !== BRANCH || payload.filePath !== FILE_PATH) {
    return jsonResponse({ error: "Destino de publicación no permitido" }, 400, corsHeaders(origin));
  }
  validateCampaign(payload.campaignJson);
  const session = await openSession(ticket, env.SESSION_SECRET);
  const repo = await githubRequest(`/repos/${OWNER}/${REPO}`, session.token);
  if (!repo.permissions?.push && !repo.permissions?.maintain && !repo.permissions?.admin) {
    return jsonResponse({ error: "La cuenta ya no tiene permiso de escritura" }, 403, corsHeaders(origin));
  }

  const jwt = await appJwt(env);
  const installation = await githubRequest(`/repos/${OWNER}/${REPO}/installation`, jwt);
  const installationToken = await githubRequest(
    `/app/installations/${installation.id}/access_tokens`,
    jwt,
    {
      method: "POST",
      body: JSON.stringify({
        repositories: [REPO],
        permissions: { contents: "write" },
      }),
    },
  );
  await githubRequest(`/repos/${OWNER}/${REPO}/dispatches`, installationToken.token, {
    method: "POST",
    body: JSON.stringify({
      event_type: "campaign-config-update",
      client_payload: { campaignJson: payload.campaignJson },
    }),
  });
  return jsonResponse({ ok: true, message: "Actualización enviada a GitHub Actions" }, 202, corsHeaders(origin));
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    try {
      if (request.method === "OPTIONS") {
        if (origin !== ALLOWED_ORIGIN) return new Response(null, { status: 403 });
        return new Response(null, { status: 204, headers: corsHeaders(origin) });
      }
      if (request.method === "GET" && url.pathname === "/api/health") {
        return jsonResponse({
          ok: true,
          service: "editorial-oauth-proxy",
          environment: "production",
          publishMode: "pull_request",
        }, 200, corsHeaders(origin));
      }
      if (url.pathname === "/api/session") {
        const authorization = request.headers.get("Authorization") || "";
        const ticket = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
        if (!ticket) return jsonResponse({ ok: false, error: "Se requiere una sesión" }, 401, corsHeaders(origin));
        await openSession(ticket, env.SESSION_SECRET);
        return jsonResponse({ ok: true }, 200, corsHeaders(origin));
      }
      if (request.method === "GET" && url.pathname === "/auth/login") {
        url.searchParams.set("action", "authorize");
        return await authorize(new Request(url, request), env);
      }
      if (request.method === "GET" && url.pathname === "/auth/callback") {
        url.searchParams.set("action", "callback");
        return await callback(new Request(url, request), env);
      }
      if (request.method === "POST" && url.pathname === "/api/publish") {
        url.searchParams.set("action", "publish");
        return await dispatchCampaign(new Request(url, request), env, origin);
      }
      if (request.method === "GET" && url.searchParams.get("action") === "authorize") {
        return await authorize(request, env);
      }
      if (request.method === "GET" && url.searchParams.get("action") === "callback") {
        return await callback(request, env);
      }
      if (request.method === "POST" && url.searchParams.get("action") === "publish") {
        return await dispatchCampaign(request, env, origin);
      }
      if (env.ASSETS) return await env.ASSETS.fetch(request);
      return jsonResponse({ error: "Ruta no encontrada" }, 404, corsHeaders(origin));
    } catch (error) {
      if (error instanceof HttpError) {
        return jsonResponse({ error: error.message }, error.status, corsHeaders(origin));
      }
      console.error("Fallo interno en el Worker de configuración", error?.name || "Error");
      return jsonResponse({ error: "Error interno" }, 500, corsHeaders(origin));
    }
  },
};
