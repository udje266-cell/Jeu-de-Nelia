// Logique des rappels, sans dépendance : testable avec Node comme avec Deno.
export type Abo = { endpoint: string; heures: string[]; zone: string; dernier: string | null };

// Seuls les vrais services de notification sont acceptés : le serveur n'appelle rien d'autre.
const HOTES = [/^fcm\.googleapis\.com$/, /^([\w-]+\.)*push\.apple\.com$/, /^([\w-]+\.)*push\.services\.mozilla\.com$/, /^([\w-]+\.)*notify\.windows\.com$/];

export function valide(b: any): Omit<Abo, "dernier"> | null {
  try {
    if (typeof b.endpoint !== "string" || b.endpoint.length > 1000) return null;
    const u = new URL(b.endpoint);
    if (u.protocol !== "https:" || u.port || u.username || !HOTES.some((h) => h.test(u.hostname))) return null;
    const heures = [...new Set(b.heures as string[])];
    if (!heures.length || heures.length > 2 || heures.some((h) => !/^([01]\d|2[0-3]):[0-5]\d$/.test(h))) return null;
    if (typeof b.zone !== "string" || b.zone.length > 60) return null;
    new Intl.DateTimeFormat("fr-FR", { timeZone: b.zone });
    return { endpoint: u.href, heures, zone: b.zone };
  } catch {
    return null;
  }
}

// Un rappel est dû pendant les 15 minutes qui suivent son heure, une seule fois.
export function du(a: Abo, now = new Date()): boolean {
  const [h, m] = new Intl.DateTimeFormat("fr-FR", { timeZone: a.zone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .format(now).split(":").map(Number);
  if (a.dernier && now.getTime() - Date.parse(a.dernier) < 16 * 60000) return false;
  return a.heures.some((x) => {
    const [i, j] = x.split(":").map(Number);
    return (h * 60 + m - i * 60 - j + 1440) % 1440 < 15;
  });
}

const b64 = (x: ArrayBuffer | string) => {
  const o = typeof x === "string" ? new TextEncoder().encode(x) : new Uint8Array(x);
  return btoa(String.fromCharCode(...o)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const EC = { name: "ECDSA", namedCurve: "P-256" };

export async function creerCle() {
  const k = await crypto.subtle.generateKey(EC, true, ["sign", "verify"]) as CryptoKeyPair;
  return { publique: b64(await crypto.subtle.exportKey("raw", k.publicKey)), privee: await crypto.subtle.exportKey("jwk", k.privateKey) };
}

// Notification sans contenu : le téléphone écrit lui-même le message, vos objectifs ne passent jamais ici.
export async function requete(endpoint: string, cle: { publique: string; privee: JsonWebKey }, contact: string, now = Date.now()) {
  const k = await crypto.subtle.importKey("jwk", cle.privee, EC, false, ["sign"]);
  const t = b64(JSON.stringify({ typ: "JWT", alg: "ES256" })) + "." +
    b64(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 3600 * 12, sub: contact }));
  const s = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, k, new TextEncoder().encode(t));
  return { method: "POST", redirect: "error" as const, headers: { TTL: "3600", Urgency: "normal", Authorization: `vapid t=${t}.${b64(s)}, k=${cle.publique}` } };
}
