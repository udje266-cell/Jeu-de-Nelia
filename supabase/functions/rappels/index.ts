// GET : clé publique. POST {action} : enregistrer, retirer, essai, tick (appelé chaque minute par la base).
// tick est sans risque s'il est appelé par un inconnu : il n'envoie que ce qui est dû, une seule fois.
import { creerCle, du, requete, valide } from "./core.ts";

const URL_BASE = Deno.env.get("SUPABASE_URL")!;
const SECRET = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}").default;
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
const MAX = 50; // jeu personnel : pas plus d'appareils que ça
const rep = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });

async function base(chemin: string, method = "GET", body?: unknown, prefer = "return=representation") {
  const h: Record<string, string> = { apikey: SECRET, "Content-Type": "application/json", Prefer: prefer };
  if (SECRET.startsWith("ey")) h.Authorization = "Bearer " + SECRET;
  const r = await fetch(`${URL_BASE}/rest/v1/${chemin}`, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) throw new Error(`base ${r.status}`);
  const t = await r.text();
  return t ? JSON.parse(t) : [];
}

async function cle() {
  const [k] = await base("rappels_cle?id=eq.1");
  if (k) return k;
  await base("rappels_cle?on_conflict=id", "POST", { id: 1, ...(await creerCle()) }, "resolution=ignore-duplicates");
  return (await base("rappels_cle?id=eq.1"))[0];
}

const ligne = (e: string) => "rappels_abonnes?endpoint=eq." + encodeURIComponent(e);

async function envoyer(endpoint: string) {
  const r = await fetch(endpoint, await requete(endpoint, await cle(), Deno.env.get("SITE_URL") ?? URL_BASE));
  await r.body?.cancel();
  if (r.status === 404 || r.status === 410) await base(ligne(endpoint), "DELETE");
  else if (!r.ok) console.error("envoi refusé", r.status);
  return r.ok;
}

// réserve l'envoi en base : deux appels simultanés n'envoient pas deux fois
async function reserver(endpoint: string, champ: "dernier" | "essai", minutes: number) {
  const avant = new Date(Date.now() - minutes * 60000).toISOString();
  return (await base(`${ligne(endpoint)}&or=(${champ}.is.null,${champ}.lt.%22${avant}%22)`, "PATCH", { [champ]: new Date().toISOString() })).length > 0;
}

Deno.serve(async (q) => {
  if (q.method === "OPTIONS") return new Response(null, { headers: CORS });
  try {
    if (q.method === "GET") return rep({ cle: (await cle()).publique });
    if (q.method !== "POST") return rep({ erreur: "méthode" }, 405);
    const t = await q.text();
    if (t.length > 4000) return rep({ erreur: "trop long" }, 413);
    const b = JSON.parse(t);
    if (b.action === "tick") {
      let n = 0;
      for (const a of await base("rappels_abonnes?select=*")) if (du(a) && await reserver(a.endpoint, "dernier", 16) && await envoyer(a.endpoint).catch(() => false)) n++;
      return rep({ envoyes: n });
    }
    if (b.action === "retirer" && typeof b.endpoint === "string") {
      await base(ligne(b.endpoint), "DELETE");
      return rep({ ok: true });
    }
    if (b.action === "essai" && typeof b.endpoint === "string") {
      if (!await reserver(b.endpoint, "essai", .3)) return rep({ erreur: "attends un peu" }, 429);
      return rep({ ok: await envoyer(b.endpoint) });
    }
    if (b.action === "enregistrer") {
      const a = valide(b);
      if (!a) return rep({ erreur: "abonnement invalide" }, 400);
      const connus = await base("rappels_abonnes?select=endpoint");
      if (connus.length >= MAX && !connus.some((x: { endpoint: string }) => x.endpoint === a.endpoint)) return rep({ erreur: "complet" }, 403);
      await base("rappels_abonnes?on_conflict=endpoint", "POST", a, "resolution=merge-duplicates");
      return rep({ ok: true });
    }
    return rep({ erreur: "action inconnue" }, 400);
  } catch (e) {
    console.error(e);
    return rep({ erreur: "serveur" }, 500);
  }
});
