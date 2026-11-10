// Kuyruktaki senaryoları okunabilir bir listeye çevirir: node scripts/list-queue.js → SENARYOLAR.md
const fs = require("fs");
const db = require("../content/db.json").records;
const used = new Set(db.map((r) => r.queueFile));
const tz = "Europe/Istanbul";
const today = new Date(new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date()));
const day = (i) => new Date(today.getTime() + (i + 1) * 864e5).toLocaleDateString("tr-TR", { day: "numeric", month: "long", weekday: "long" });
const vis = (v) => {
  switch (v.type) {
    case "hook": return "Ekranda: " + v.lines.join(" / ");
    case "phone": return "Uygulama ekranı" + (v.headline ? ': "' + v.headline + '"' : "") + (v.cards && v.cards.length ? " + kartlar" : "");
    case "text": return 'Yazı: "' + v.headline + '"';
    case "list": return "Liste: " + v.items.join(" · ");
    case "stat": return "Büyük sayı: " + v.value + " — " + v.label;
    case "streak": return 'Kopan zincir animasyonu: "' + v.label + '"';
    case "ayah": return "Ayet (" + v.ref + '): "' + v.meaning + '"';
    case "cta": return 'Kapanış: "' + v.headline + '" + "' + v.button + '" düğmesi';
    case "sources": return "Kaynaklar: " + v.items.join(" · ");
    default: return v.type;
  }
};
let md = "# Sebat — Hazır Senaryolar\n\nHer gün 12:30'da sıradaki **reklam**, 20:30'da sıradaki **dini bilgi** videosu bu senaryolardan üretilip paylaşılır. Her senaryo bir kez kullanılır.\n\n";
for (const [k, title, time] of [["ad", "Reklam videoları", "12:30"], ["fact", "Dini bilgi videoları", "20:30"]]) {
  md += `## ${title} (${time})\n\n`;
  let i = 0;
  for (const f of fs.readdirSync("content/queue/" + k).filter((x) => x.endsWith(".json")).sort()) {
    if (used.has(`content/queue/${k}/${f}`)) continue;
    const s = JSON.parse(fs.readFileSync(`content/queue/${k}/${f}`, "utf8"));
    md += `### ${day(i)} — ${s.topic}\n\n`;
    if (s.prebuilt) md += "*Hazır video (eski reklam testinden, Ahmet sesi)*\n\n" + s.lines.map((l, j) => `${j + 1}. ${l}`).join("\n") + "\n\n";
    else md += s.scenes.map((sc, j) => `${j + 1}. **${sc.vo}**  \n   _${vis(sc.visual)}_`).join("\n") + "\n\n";
    md += `**Açıklama:** ${s.caption.split("\n\n")[0]}\n\n---\n\n`;
    i++;
  }
}
fs.writeFileSync("SENARYOLAR.md", md);
console.log("SENARYOLAR.md güncellendi");
