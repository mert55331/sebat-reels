// Meta Graph API Explorer'dan alınan kısa ömürlü kullanıcı token'ını süresiz Sayfa token'ına çevirir,
// bağlı Instagram profesyonel hesabının kimliğini bulur ve .env'e yazar. Token'lar ekrana yazdırılmaz.
// .env'de gerekli: META_APP_ID, META_APP_SECRET, IG_SHORT_TOKEN
// Çalıştır: npm run ig:token
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { P } from "./lib/paths";

const V = process.env.IG_GRAPH_VERSION || "v23.0";
const env = (k: string) => {
  const v = process.env[k];
  if (!v) throw new Error(`.env içinde ${k} boş`);
  return v;
};
const get = async (path: string, params: Record<string, string>) => {
  const r = await fetch(`https://graph.facebook.com/${V}/${path}?${new URLSearchParams(params)}`);
  const j = (await r.json()) as Record<string, unknown> & { error?: { message: string } };
  if (j.error) throw new Error(j.error.message);
  return j;
};

const setEnv = (vals: Record<string, string>) => {
  const file = join(P.root, ".env");
  let t = readFileSync(file, "utf8");
  for (const [k, v] of Object.entries(vals)) {
    const re = new RegExp(`^${k}=.*$`, "m");
    t = re.test(t) ? t.replace(re, `${k}=${v}`) : `${t.trimEnd()}\n${k}=${v}\n`;
  }
  writeFileSync(file, t);
};

const main = async () => {
  // 1) Kısa ömürlü → uzun ömürlü kullanıcı token'ı (60 gün)
  const long = await get("oauth/access_token", {
    grant_type: "fb_exchange_token",
    client_id: env("META_APP_ID"),
    client_secret: env("META_APP_SECRET"),
    fb_exchange_token: env("IG_SHORT_TOKEN"),
  });
  const userToken = String(long.access_token);
  console.log("✓ Uzun ömürlü kullanıcı token'ı alındı");

  // 2) Sayfalar → uzun ömürlü kullanıcı token'ından türeyen Sayfa token'ı süresizdir
  const pages = (await get("me/accounts", { access_token: userToken, fields: "id,name,access_token,instagram_business_account{id,username}" })) as {
    data?: { id: string; name: string; access_token: string; instagram_business_account?: { id: string; username: string } }[];
  };
  const list = pages.data ?? [];
  console.log(`Sayfalar: ${list.map((p) => `${p.name}${p.instagram_business_account ? ` → @${p.instagram_business_account.username}` : " (Instagram bağlı değil)"}`).join(", ") || "yok"}`);
  const page = list.find((p) => p.instagram_business_account);
  if (!page) throw new Error("Instagram profesyonel hesabına bağlı bir Facebook Sayfası bulunamadı (izinlerde Sayfa seçildi mi?)");

  // 3) Sayfa token'ının süresini kontrol et
  const dbg = (await get("debug_token", { input_token: page.access_token, access_token: `${env("META_APP_ID")}|${env("META_APP_SECRET")}` })) as {
    data?: { expires_at?: number; scopes?: string[] };
  };
  const exp = dbg.data?.expires_at ?? 0;
  console.log(`✓ Sayfa: ${page.name}, Instagram: @${page.instagram_business_account!.username}`);
  console.log(`  Token süresi: ${exp === 0 ? "süresiz" : new Date(exp * 1000).toISOString().slice(0, 10)}`);
  const need = ["instagram_basic", "instagram_content_publish"];
  const missing = need.filter((s) => !(dbg.data?.scopes ?? []).includes(s));
  if (missing.length) console.log(`! Eksik izin: ${missing.join(", ")} — Graph API Explorer'da bu izinleri ekleyip yeniden token alın.`);

  setEnv({ IG_USER_ID: page.instagram_business_account!.id, IG_ACCESS_TOKEN: page.access_token, IG_SHORT_TOKEN: "" });
  console.log("✓ IG_USER_ID ve IG_ACCESS_TOKEN .env dosyasına yazıldı (kısa token silindi).");
};
main().catch((e) => {
  console.error("✗", e.message);
  process.exit(1);
});
