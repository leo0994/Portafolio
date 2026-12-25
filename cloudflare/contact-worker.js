const allowedOrigins = new Set([
  "https://leobarrantes.dev",
  "https://www.leobarrantes.dev",
]);
const maxBodyBytes = 10_000;

function jsonResponse(body, status, origin) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Vary": "Origin",
  };

  if (origin && allowedOrigins.has(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }

  return new Response(JSON.stringify(body), { status, headers });
}

async function readJsonBody(request) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error("Missing request body");

  const chunks = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    total += value.byteLength;
    if (total > maxBodyBytes) {
      await reader.cancel();
      throw new RangeError("Request body too large");
    }

    chunks.push(value);
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return JSON.parse(new TextDecoder().decode(bytes));
}

function isValidSubmission(data) {
  return (
    data &&
    typeof data === "object" &&
    typeof data.nombre === "string" &&
    data.nombre.trim().length > 0 &&
    data.nombre.length <= 80 &&
    typeof data.apellido === "string" &&
    data.apellido.trim().length > 0 &&
    data.apellido.length <= 80 &&
    typeof data.email === "string" &&
    data.email.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) &&
    typeof data.telefono === "string" &&
    data.telefono.trim().length > 0 &&
    data.telefono.length <= 40 &&
    (data.telefonoPais === undefined ||
      (typeof data.telefonoPais === "string" &&
        /^[A-Z]{2}$/.test(data.telefonoPais))) &&
    typeof data.mensaje === "string" &&
    data.mensaje.trim().length > 0 &&
    data.mensaje.length <= 5000 &&
    typeof data.website === "string" &&
    data.website.length <= 200 &&
    typeof data.turnstileToken === "string" &&
    data.turnstileToken.length > 0 &&
    data.turnstileToken.length <= 4096
  );
}

// BLOCKED_WORDS (secreto opcional): palabras separadas por comas que no se
// aceptan en el mensaje. Se guardan en Cloudflare porque este código es público.
function plainText(text) {
  const lookalikes = { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", "@": "a", $: "s" };
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[01345@$]/g, (char) => lookalikes[char]);
}

function hasBlockedWord(text, blockedWords = "") {
  const clean = plainText(text);
  return blockedWords
    .split(",")
    .map((word) => plainText(word).replace(/[^a-z]/g, ""))
    .filter((word) => word.length > 2)
    .some((word) =>
      new RegExp(
        `(?<![a-z])${[...word].join("+[^a-z]*")}+(?![a-z])`,
      ).test(clean),
    );
}

async function verifyTurnstile(token, request, secret) {
  const response = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        secret,
        response: token,
        remoteip: request.headers.get("CF-Connecting-IP") ?? "",
      }),
    },
  );
  if (!response.ok) return false;

  const result = await response.json();
  return (
    result.success === true &&
    result.action === "contact" &&
    allowedOrigins.has(`https://${result.hostname}`)
  );
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    const path = new URL(request.url).pathname;

    if (path !== "/contact") {
      return jsonResponse({ ok: false }, 404, origin);
    }

    if (!origin || !allowedOrigins.has(origin)) {
      return jsonResponse({ ok: false }, 403, origin);
    }

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": origin,
          "Access-Control-Allow-Methods": "POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
          "Access-Control-Max-Age": "86400",
          "Vary": "Origin",
        },
      });
    }

    if (request.method !== "POST") {
      return jsonResponse({ ok: false }, 405, origin);
    }

    if (
      !request.headers
        .get("Content-Type")
        ?.toLowerCase()
        .startsWith("application/json")
    ) {
      return jsonResponse({ ok: false }, 415, origin);
    }

    if (Number(request.headers.get("Content-Length")) > maxBodyBytes) {
      return jsonResponse({ ok: false }, 413, origin);
    }

    if (!env.TURNSTILE_SECRET_KEY || !env.APPS_SCRIPT_URL || !env.CONTACT_SHARED_SECRET) {
      return jsonResponse({ ok: false }, 503, origin);
    }

    let data;
    try {
      data = await readJsonBody(request);
    } catch (error) {
      return jsonResponse(
        { ok: false },
        error instanceof RangeError ? 413 : 400,
        origin,
      );
    }

    if (!isValidSubmission(data)) {
      return jsonResponse({ ok: false }, 400, origin);
    }

    if (data.website.trim()) {
      return jsonResponse({ ok: true }, 200, origin);
    }

    try {
      const verified = await verifyTurnstile(
        data.turnstileToken,
        request,
        env.TURNSTILE_SECRET_KEY,
      );
      if (!verified) {
        return jsonResponse({ ok: false }, 400, origin);
      }

      if (hasBlockedWord(data.mensaje, env.BLOCKED_WORDS)) {
        return jsonResponse({ ok: false }, 422, origin);
      }

      const response = await fetch(env.APPS_SCRIPT_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          sharedSecret: env.CONTACT_SHARED_SECRET,
        }),
        redirect: "follow",
      });
      if (!response.ok) {
        return jsonResponse({ ok: false }, 502, origin);
      }

      const result = await response.json();
      if (result.ok !== true) {
        return jsonResponse({ ok: false }, 502, origin);
      }

      return jsonResponse({ ok: true }, 200, origin);
    } catch {
      return jsonResponse({ ok: false }, 502, origin);
    }
  },
};
