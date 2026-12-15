const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_WINDOW_LIMIT = 10;

function doPost(event) {
  const properties = PropertiesService.getScriptProperties();
  const data = JSON.parse(event.postData.contents);

  if (
    !properties.getProperty("CONTACT_SHARED_SECRET") ||
    data.sharedSecret !== properties.getProperty("CONTACT_SHARED_SECRET")
  ) {
    return jsonOutput({ ok: false });
  }

  if (!isValidContact(data) || data.website.trim()) {
    return jsonOutput({ ok: false });
  }

  if (!claimRateLimit(properties)) {
    return jsonOutput({ ok: false });
  }

  const recipient = properties.getProperty("CONTACT_TO_EMAIL");
  if (!recipient || MailApp.getRemainingDailyQuota() < 1) {
    return jsonOutput({ ok: false });
  }

  const fullName = `${data.nombre.trim()} ${data.apellido.trim()}`;
  const subject = "Nuevo mensaje desde leobarrantes.dev";
  const plainBody = [
    `Nombre: ${fullName}`,
    `Correo: ${data.email.trim()}`,
    `Teléfono: ${describePhone(data)}`,
    "",
    data.mensaje.trim(),
  ].join("\n");

  MailApp.sendEmail({
    to: recipient,
    subject,
    body: plainBody,
    htmlBody: buildHtmlEmail(data, fullName),
    replyTo: data.email.trim(),
    name: "Portafolio de Leo Barrantes",
  });

  return jsonOutput({ ok: true });
}

function isValidContact(data) {
  return Boolean(
    data &&
      typeof data.nombre === "string" &&
      data.nombre.trim() &&
      data.nombre.length <= 80 &&
      typeof data.apellido === "string" &&
      data.apellido.trim() &&
      data.apellido.length <= 80 &&
      typeof data.email === "string" &&
      data.email.length <= 254 &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) &&
      typeof data.telefono === "string" &&
      data.telefono.trim() &&
      data.telefono.length <= 40 &&
      (data.telefonoPais === undefined ||
        (typeof data.telefonoPais === "string" &&
          /^[A-Z]{2}$/.test(data.telefonoPais))) &&
      typeof data.mensaje === "string" &&
      data.mensaje.trim() &&
      data.mensaje.length <= 5000 &&
      typeof data.website === "string" &&
      data.website.length <= 200
  );
}

function claimRateLimit(properties) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return false;

  try {
    const window = Math.floor(Date.now() / RATE_WINDOW_MS);
    const current = JSON.parse(
      properties.getProperty("CONTACT_RATE_WINDOW") || "{}",
    );
    if (current.window !== window) {
      current.window = window;
      current.count = 0;
    }
    if (current.count >= RATE_WINDOW_LIMIT) return false;

    current.count += 1;
    properties.setProperty("CONTACT_RATE_WINDOW", JSON.stringify(current));
    return true;
  } finally {
    lock.releaseLock();
  }
}

function buildHtmlEmail(data, fullName) {
  const name = escapeHtml(fullName);
  const email = escapeHtml(data.email.trim());
  const phone = escapeHtml(describePhone(data));
  const message = escapeHtml(data.mensaje.trim()).replace(/\r?\n/g, "<br>");

  return `
    <div style="margin:0;background:#07111f;padding:32px 12px;font-family:Arial,sans-serif;color:#eaf4ff">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;margin:0 auto;background:#101d2d;border:1px solid #26384d;border-radius:16px;overflow:hidden">
        <tr><td style="padding:28px 32px;border-bottom:1px solid #26384d">
          <div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#74d7ff">Portafolio · leobarrantes.dev</div>
          <h1 style="margin:12px 0 0;font-size:24px;line-height:1.3;color:#fff">Nuevo mensaje de contacto</h1>
        </td></tr>
        <tr><td style="padding:28px 32px">
          <p style="margin:0 0 20px;color:#c5d5e6">Recibiste una nueva solicitud desde tu portafolio.</p>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse">
            <tr><td style="padding:10px 0;color:#8da7c0;width:120px">Nombre</td><td style="padding:10px 0;color:#fff">${name}</td></tr>
            <tr><td style="padding:10px 0;color:#8da7c0">Correo</td><td style="padding:10px 0"><a href="mailto:${email}" style="color:#74d7ff;text-decoration:none">${email}</a></td></tr>
            <tr><td style="padding:10px 0;color:#8da7c0">Teléfono</td><td style="padding:10px 0;color:#fff">${phone}</td></tr>
          </table>
          <div style="margin-top:20px;padding:20px;background:#0a1523;border:1px solid #26384d;border-radius:12px">
            <div style="margin-bottom:10px;color:#74d7ff;font-size:13px;font-weight:bold;text-transform:uppercase;letter-spacing:1px">Mensaje</div>
            <div style="color:#eaf4ff;line-height:1.7;overflow-wrap:anywhere">${message}</div>
          </div>
          <p style="margin:24px 0 0;color:#8da7c0;font-size:13px">Puedes responder directamente a este correo para contactar a ${name}.</p>
        </td></tr>
      </table>
    </div>`;
}

const PHONE_COUNTRIES = {
  CR: ["Costa Rica", "506"],
  US: ["Estados Unidos", "1"],
  MX: ["México", "52"],
  ES: ["España", "34"],
  CO: ["Colombia", "57"],
  PA: ["Panamá", "507"],
  NI: ["Nicaragua", "505"],
  GT: ["Guatemala", "502"],
  SV: ["El Salvador", "503"],
  HN: ["Honduras", "504"],
  AR: ["Argentina", "54"],
  CL: ["Chile", "56"],
  PE: ["Perú", "51"],
  VE: ["Venezuela", "58"],
  EC: ["Ecuador", "593"],
  DO: ["República Dominicana", "1"],
  CA: ["Canadá", "1"],
  GB: ["Reino Unido", "44"],
  DE: ["Alemania", "49"],
  FR: ["Francia", "33"],
  IT: ["Italia", "39"],
  BR: ["Brasil", "55"],
};

// "+5060000 0000" + "CR" → "+506 0000 0000 · 🇨🇷 Costa Rica"
function describePhone(data) {
  let phone = data.telefono.trim();
  const iso2 = data.telefonoPais;
  if (!iso2) return phone;

  const country = PHONE_COUNTRIES[iso2];
  if (country && /^\+\d+$/.test(phone) && phone.startsWith(`+${country[1]}`)) {
    phone = `+${country[1]} ${phone.slice(country[1].length + 1)}`;
  }
  const flag = String.fromCodePoint(
    ...[...iso2].map((letter) => 0x1f1e6 + letter.charCodeAt(0) - 65),
  );
  return `${phone} · ${flag} ${country ? country[0] : iso2}`;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

function jsonOutput(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(
    ContentService.MimeType.JSON,
  );
}
