// Ücretsiz mod için hazır senaryo kuyruğu (10 Kasım 2026'da Claude Code tarafından yazıldı).
// Çalıştır: node --import tsx scripts/seed-queue.ts  → content/queue/{ad,fact}/*.json
// Her dini bilgi senaryosu content/facts.json'daki doğrulanmış bir kayda dayanır.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { P } from "./lib/paths";

type Src = { title: string; url: string; note: string };
const facts = (JSON.parse(readFileSync(P.facts, "utf8")) as { facts: { id: string; sources: Src[] }[] }).facts;
const AD_TAGS = ["#sebat", "#namaz", "#namazkılmak", "#namazdüzeni", "#alışkanlık", "#66gün", "#manevigelişim", "#müslüman"];
const FACT_TAGS = ["#kuran", "#kuranıkerim", "#dinibilgi", "#islam", "#ayet", "#sebat"];
const CTA_SUB = "Planını ücretsiz oluştur";
const BTN = "Planımı oluştur";

const ad = (angle: string, topic: string, scenes: unknown[], caption: string, music: "ad-reels" | "ad-main" = "ad-reels") => ({
  kind: "ad",
  topic,
  angle,
  hook: (scenes[0] as { vo: string }).vo,
  music,
  scenes,
  caption: `${caption}\n\nPlanını ücretsiz oluşturmak için profildeki bağlantıya dokun.`,
  hashtags: AD_TAGS,
  sources: [],
  factId: "",
});

const fact = (factId: string, topic: string, angle: string, scenes: unknown[], body: string, extraTags: string[] = []) => {
  const f = facts.find((x) => x.id === factId);
  if (!f) throw new Error(`Bilgi yok: ${factId}`);
  const src = f.sources;
  return {
    kind: "fact",
    topic,
    angle,
    hook: (scenes[0] as { vo: string }).vo,
    music: "fact-calm",
    factId,
    scenes: [
      ...scenes,
      {
        vo: "Kaynaklar açıklamada. Kaydetmeyi unutma.",
        visual: { type: "sources", title: "Kaynaklar", items: src.map((s) => s.title.replace(/^.*?, "(.+)", TDV İslâm Ansiklopedisi$/, "TDV İslâm Ansiklopedisi · $1")).slice(0, 4), badge: "Doğrulanmış bilgi" },
      },
    ],
    caption: `${body}\n\nNasıl doğruladık? Sayılar Tanzil Kur'an metni üzerinde kodla yeniden sayıldı, bilgiler TDV İslâm Ansiklopedisi ile karşılaştırıldı.\n\nKaynaklar:\n${src.map((s) => `• ${s.title}${s.url ? ` — ${s.url.replace(/^https?:\/\//, "")}` : ""}`).join("\n")}`,
    hashtags: [...FACT_TAGS, ...extraTags],
    sources: src,
  };
};

const hook = (vo: string, lines: string[], accent: string[] = []) => ({ vo, visual: { type: "hook", lines, accent } });
const phone = (vo: string, screen: string, headline: string, cards: string[] = [], scroll: [number, number] = [0, 0.1]) => ({
  vo,
  visual: { type: "phone", screen, headline, cards, scroll },
});
const text = (vo: string, headline: string, kicker = "", sub = "") => ({ vo, visual: { type: "text", headline, kicker, sub } });
const list = (vo: string, title: string, items: string[]) => ({ vo, visual: { type: "list", title, items } });
const stat = (vo: string, value: string, label: string, sub = "") => ({ vo, visual: { type: "stat", value, label, sub } });
const streak = (vo: string, days: number, breakAt: number, label: string) => ({ vo, visual: { type: "streak", days, breakAt, label } });
const cta = (vo: string, headline: string) => ({ vo, visual: { type: "cta", headline, sub: CTA_SUB, button: BTN } });
const ayah = (vo: string, ref: string, words: [number, number], meaning: string, label = "Anlam") => ({
  vo,
  visual: { type: "ayah", ref, words, arabic: "", meaning, label },
});

const ADS = [
  ad("sabah-rutini", "Kalkış saatine göre sabah planı", [
    hook("Sabah namazına bir türlü uyanamıyor musun?", ["SABAH NAMAZINA", "UYANAMIYOR MUSUN?"], ["UYANAMIYOR"]),
    text("Sorun sende değil; plan senin saatine göre kurulmalı.", "Plan senin saatine göre kurulmalı"),
    phone("Sebat kalkış saatini soruyor ve sabah planını ona göre hazırlıyor.", "wake", "Kalkış saatine göre sabah planı"),
    phone("Hatırlatmalar ve küçük adımlarla sabah, rutinin parçası oluyor.", "planTop", "Hatırlatma ve küçük adımlar", ["features"]),
    cta("Sabah planını Sebat'la bugün oluştur.", "Sabah planını bugün oluştur"),
  ], "Sabah namazına uyanmak zor geliyorsa, sorun irade değil plan olabilir. ☀️\n\nSebat kalkış saatini sorar ve sabah planını senin saatine göre kurar."),
  ad("namaz-ogrenmek", "Namazı sıfırdan öğrenmek", [
    hook("Namaz kılmayı bilmiyorum diye başlamayı mı erteliyorsun?", ["NAMAZ KILMAYI", "BİLMİYOR MUSUN?"], ["BİLMİYOR"]),
    text("Bunda utanacak hiçbir şey yok; herkes bir yerden başlar.", "Herkes bir yerden başlar"),
    phone("Sebat'ta ilk adım belli: abdest almayı öğren.", "planTop", "İlk adım: abdest", ["firstStep"]),
    list("Günde beş dakikalık derslerle, on dört derste kılmaya başla.", "Adım adım öğren", ["Günde 5 dakikalık dersler", "14 derste kılmaya başla", "İlk namaz: akşam"]),
    cta("Namazı öğrenmeye bugün, Sebat'la başla.", "Öğrenmeye bugün başla"),
  ], "Namazı bilmemek başlamana engel değil. 📖\n\nSebat'ta günde 5 dakikalık derslerle abdestten başlarsın; 14 dersin sonunda akşam namazıyla kılmaya başlarsın."),
  ad("yeniden-baslamak", "Ara verdikten sonra yeniden başlamak", [
    hook("Ara verdin diye her şey bitmedi.", ["ARA VERDİN DİYE", "HER ŞEY BİTMEDİ"], ["BİTMEDİ"]),
    streak("Zincir kopabilir; önemli olan yeniden başlayabilmek.", 10, 5, "Kopan zincir yeniden kurulur."),
    phone("Sebat seni en çok neyin zorladığını sorar ve planı ona göre kurar.", "struggle", "Zorlandığın yeri soruyor", [], [0, 0.15]),
    phone("Sonra altmış altı günlük yolunu adım adım önüne koyar.", "planFull", "66 günlük yolun adım adım", ["yolun"], [0.45, 0.6]),
    cta("Yeniden başlamak için bugün iyi bir gün.", "Bugün yeniden başla"),
  ], "Ara vermek bir son değil. 🤍\n\nSebat seni zorlayan şeyleri sorar ve 66 günlük yolunu adım adım yeniden kurar."),
  ad("tek-vakit", "Tek vakitle başlamak", [
    hook("Beş vakit birden zor mu geliyor?", ["BEŞ VAKİT", "ZOR MU GELİYOR?"], ["ZOR"]),
    text("O zaman her şeyi bir kenara bırak ve tek vakitle başla.", "Tek vakitle başla"),
    phone("Sebat önce bir vakti oturtur, sonra planına yenisini ekler.", "planFull", "Vakitler sırayla eklenir", ["yolun"], [0.45, 0.55]),
    list("Örneğin akşamla başla, diğer vakitler haftalar içinde sırayla gelsin.", "Örnek plan", ["Önce akşam", "Sonra yatsı", "Sonra öğle ve ikindi"]),
    cta("Küçük başla, Sebat'la kalıcı ol.", "Küçük başla, kalıcı ol"),
  ], "Beş vakti birden denemek çoğu zaman bırakmakla bitiyor. 🌙\n\nSebat önce tek bir vakti oturtur, sonra diğerlerini sırayla ekler."),
  ad("mesai-duzeni", "Yoğun iş temposunda öğle ve ikindi", [
    hook("İş yoğunluğundan namaza bir türlü vakit kalmıyor mu?", ["İŞTEN NAMAZA", "VAKİT KALMIYOR MU?"], ["VAKİT"]),
    phone("Sebat günlük düzenini ve mesai saatlerini öğreniyor.", "routine", "Günlük düzenini soruyor"),
    phone("Sonra iş düzenine göre öğle ve ikindi için bir plan çıkarıyor.", "planTop", "İş düzenine göre öğle–ikindi", ["features"]),
    text("Hayatını plana değil, planı hayatına uydur.", "Planı hayatına uydur"),
    cta("Planını ücretsiz oluşturmak için Sebat'ı dene.", "Planını ücretsiz oluştur"),
  ], "Mesai varken öğle ve ikindi mi kaçıyor? 💼\n\nSebat günlük düzenini öğrenir ve iş temposuna uygun bir öğle–ikindi planı önerir.", "ad-main"),
  ad("gunluk-hedef", "Her gün küçük ve net bir adım", [
    hook("Büyük hedefler bazen insanı başlamadan yorar.", ["BÜYÜK HEDEFLER", "YORAR"], ["YORAR"]),
    text("Seni ileri taşıyan, her gün atılan küçük adımlardır.", "Küçük adımlar ilerletir"),
    phone("Sebat sana her gün küçük ve net bir adım verir.", "planTop", "Her gün küçük, net bir adım", ["firstStep"]),
    list("Beş dakikalık dersler, hatırlatmalar ve anına bağlama ile.", "Planındakiler", ["5 dakikalık dersler", "Hatırlatmalar", "Anına bağlama"]),
    cta("Bugünkü küçük adımını Sebat'la at.", "Bugünkü adımını at"),
  ], "Büyük hedefler korkutabilir; küçük adımlar ise ilerletir. 👣\n\nSebat sana her gün küçük ve net bir adım verir."),
  ad("kisisel-oneriler", "Kişiye özel öneriler", [
    hook("Herkesin namaz planı aynı olamaz.", ["HERKESİN PLANI", "AYNI OLAMAZ"], ["AYNI"]),
    phone("Sebat önce namazı ne kadar bildiğini soruyor.", "know", "Ne kadar bildiğini soruyor"),
    phone("Neden başlamak istediğini ve gününün nasıl geçtiğini öğreniyor.", "why", "Neden başlamak istiyorsun?"),
    list("Sonra hatırlatma, ilk on dakika kuralı gibi sana özel öneriler sunuyor.", "Sana özel öneriler", ["Hatırlatma + anına bağlama", "İlk 10 dakika kuralı", "Mesai düzenine göre"]),
    cta("Sana özel planını Sebat'ta oluştur.", "Sana özel planını oluştur"),
  ], "Herkesin günü, bilgisi ve zorlandığı şey farklı. ✨\n\nSebat birkaç kısa soruyla seni tanır ve sana özel öneriler içeren bir plan hazırlar."),
  ad("ilerleme", "Yolunun neresinde olduğunu görmek", [
    hook("Namaz yolculuğunda bugün nerede olduğunu ve nereye gittiğini görmek ister misin?", ["NEREYE GİTTİĞİNİ", "GÖRMEK İSTER MİSİN?"], ["GÖRMEK"]),
    stat("Sebat'ta altmış altı günlük bir yolun var.", "66", "günlük yolculuk"),
    phone("Hangi haftada hangi vaktin ekleneceğini önceden, tek ekranda görürsün.", "planFull", "Hafta hafta yolun", ["yolun"], [0.45, 0.6]),
    phone("Planın, senin cevaplarına göre adım adım hazırlanır.", "checklist", "Cevaplarına göre hazırlanır"),
    cta("Yolculuğunun ilk gününü bugün başlat.", "İlk gününü bugün başlat"),
  ], "Nereye gittiğini bilmek devam etmeyi kolaylaştırır. 🗺️\n\nSebat'ta 66 günlük yolunu hafta hafta görürsün."),
  ad("pazartesi", "Her pazartesi yeniden başlamak", [
    hook("Her pazartesi yeniden mi başlıyorsun?", ["HER PAZARTESİ", "YENİDEN Mİ?"], ["YENİDEN"]),
    text("Bu sefer yalnız değilsin; plan seninle.", "Bu sefer plan seninle"),
    phone("Sebat birkaç kısa soruyla seni tanıyor.", "welcome", "Birkaç kısa soru"),
    phone("Ve sana özel altmış altı günlük bir yol çiziyor.", "planTop", "Sana özel 66 günlük yol", ["yolun"]),
    list("Önce öğren, sonra tek vakitle başla, adım adım ilerle.", "Adım adım", ["Önce öğren", "Sonra tek vakit", "Adım adım beş vakit"]),
    cta("Pazartesiyi bekleme, bugün başla.", "Pazartesiyi bekleme"),
  ], "Her pazartesi yeniden başlamak yorucu. 📅\n\nBu sefer plan seninle: Sebat sana özel 66 günlük bir yol çizer."),
  ad("yol-haritasi", "Nereden başlayacağını bilmek", [
    hook("Namaza nereden başlayacağını bilmiyor musun?", ["NEREDEN", "BAŞLAYACAĞINI", "BİLMİYOR MUSUN?"], ["BAŞLAYACAĞINI"]),
    phone("Sebat'ta planın için birkaç kısa soruyu cevaplaman yeterli.", "landing", "Birkaç kısa soru yeterli"),
    phone("Sonra ilk adımın ve altmış altı günlük yol haritan hazır.", "planFull", "Yol haritan hazır", ["firstStep", "yolun"], [0, 0.08]),
    text("Böylece her sabah, o gün ne yapacağını net olarak bilirsin.", "Her gün ne yapacağını bil"),
    cta("Yol haritanı Sebat'la ücretsiz çıkar.", "Yol haritanı çıkar"),
  ], "Nereden başlayacağını bilmemek en büyük engel olabilir. 🧭\n\nSebat birkaç kısa soruyla ilk adımını ve 66 günlük yol haritanı çıkarır."),
];

const FACTS = [
  fact("meryem-34", "Kur'an'da adıyla anılan tek kadın", "Az bilinen isim ayrıntıları", [
    hook("Kur'an'da adıyla anılan tek kadın kim, biliyor musun?", ["ADI GEÇEN", "TEK KADIN"], ["KADIN"]),
    text("Hz. Meryem; Hz. İsa'nın annesi.", "Hz. Meryem", "Cevap", "Hz. İsa'nın annesi"),
    stat("Adı Kur'an'da otuz dört kez geçiyor; yirmi üçü İsa bin Meryem şeklinde.", "34", "kez adı geçiyor", "23'ü \"İsa bin Meryem\" şeklinde"),
    stat("Kur'an'ın on dokuzuncu suresi de onun adını taşıyor.", "19", "Meryem suresi", "Kur'an'ın 19. suresi"),
    ayah("Meryem suresinde: Kitapta Meryem'i de an, buyrulur.", "19:16", [0, 4], "Kitapta Meryem'i de an.", "Meryem 19/16 · anlam"),
  ], "Kur'an'da adıyla anılan tek kadın Hz. Meryem'dir. 🤍\n\nAdı Kur'an'da 34 kez geçer; bunların 23'ü \"İsa bin Meryem\" şeklindedir. Kur'an'ın 19. suresi de onun adını taşır.", ["#hzmeryem"]),
  fact("zeyd-tek-sahabi", "Kur'an'da adı geçen tek sahabi", "İslam tarihi", [
    hook("Kur'an'da adı geçen tek sahabi kim?", ["ADI GEÇEN", "TEK SAHABİ"], ["SAHABİ"]),
    text("Zeyd bin Hârise; Peygamberimizin azatlı kölesi ve evlatlığı.", "Zeyd bin Hârise", "Cevap", "Hz. Peygamber'in azatlı kölesi ve evlatlığı"),
    stat("Adı Kur'an'da yalnızca bir kez, Ahzâb suresinin otuz yedinci ayetinde geçer.", "1", "kez: Ahzâb 33/37", "Kur'an'da adı geçen tek sahabi"),
    list("Peygamberimizin yanında büyüdü ve adı, sahabeler arasında yalnızca onunki olarak Kur'an'da anıldı.", "Zeyd bin Hârise", ["Azatlı kölesi ve evlatlığı", "Peygamberimizin yanında büyüdü", "Adı Ahzâb 33/37'de geçer"]),
  ], "Kur'an'da adı geçen tek sahabi Zeyd bin Hârise'dir. 📜\n\nHz. Peygamber'in azatlı kölesi ve evlatlığı olan Zeyd'in adı, Ahzâb suresinin 37. ayetinde geçer.", ["#sahabe", "#islamtarihi"]),
  fact("kevser-en-kisa-sure", "Kur'an'ın en kısa suresi: Kevser", "Kur'an'daki az bilinen ayrıntılar", [
    hook("Kur'an'ın en kısa suresi hangisi?", ["EN KISA", "SURE"], ["KISA"]),
    text("Kevser suresi; Kur'an'ın yüz sekizinci suresi.", "Kevser suresi", "Cevap", "Kur'an'ın 108. suresi"),
    stat("Sadece üç ayet ve besmele hariç on kelimeden oluşur.", "3", "ayet", "Besmele hariç yalnızca 10 kelime"),
    ayah("İlk ayeti: Şüphesiz biz sana Kevser'i verdik.", "108:1", [0, 3], "Şüphesiz biz sana Kevser'i verdik.", "Kevser 108/1 · anlam"),
    text("Asr ve Nasr da üç ayettir; ama kelime sayısıyla en kısası Kevser'dir.", "Asr ve Nasr da üç ayettir", "Not", "En kısa: kelime sayısına göre"),
  ], "Kur'an'ın en kısa suresi Kevser'dir. 🌿\n\nSadece 3 ayet ve besmele hariç 10 kelimeden oluşur. Asr ve Nasr sureleri de 3 ayettir; ancak kelime sayısı bakımından en kısası Kevser'dir.", ["#kevsersuresi"]),
  fact("besmele-114", "Besmelesiz başlayan sure ve 114 besmele", "Kur'an'daki dikkat çekici sayısal örüntüler", [
    hook("Kur'an'da besmeleyle başlamayan tek bir sure var.", ["BESMELESİZ", "BAŞLAYAN SURE"], ["BESMELESİZ"]),
    text("O sure Tevbe suresi.", "Tevbe suresi", "Cevap"),
    ayah("Ama Neml suresinde, Hz. Süleyman'ın mektubunda besmele bir ayetin içinde geçer.", "27:30", [0, 8], "Bu mektup Süleyman'dandır ve: Rahman ve Rahim olan Allah'ın adıyla.", "Neml 27/30 · anlam"),
    stat("Böylece Kur'an'daki besmele sayısı, sure sayısı gibi yüz on dört olur.", "114", "besmele", "Sure sayısıyla aynı"),
    text("Bu, dikkat çekici bir denk geliş.", "Dikkat çekici bir denk geliş", "Not", "Sayım kodla doğrulandı"),
  ], "Tevbe suresi besmeleyle başlamaz; Neml suresinin 30. ayetinde ise Hz. Süleyman'ın mektubunda besmele geçer. ✨\n\nBöylece Kur'an'daki besmele sayısı, sure sayısı gibi 114'tür. Bu dikkat çekici bir denk geliştir.", ["#besmele"]),
  fact("hurufu-mukattaa-29", "Hurûf-ı mukattaa: 29 sure", "Kur'an'ın dilsel özellikleri", [
    hook("Elif, Lâm, Mîm... Bu harfleri hiç merak ettin mi?", ["ELİF LÂM MÎM", "NE DEMEK?"], ["NE"]),
    stat("Kur'an'da yirmi dokuz sure böyle kesik harflerle başlar.", "29", "sure bu harflerle başlar", "Hurûf-ı mukattaa: kesik harfler"),
    ayah("Bakara suresinin ilk ayeti de böyledir.", "2:1", [0, 1], "Elif, Lâm, Mîm.", "Bakara 2/1 · okunuşu"),
    list("Meryem suresi Kâf Hâ Yâ Ayn Sâd ile, Kaf suresi tek bir harfle başlar.", "Bazı örnekler", ["Elif Lâm Mîm · Bakara", "Kâf Hâ Yâ Ayn Sâd · Meryem", "Kâf · Kaf suresi"]),
    text("Anlamları hakkında alimler çok farklı görüşler bildirmiştir.", "Alimler farklı görüşler bildirmiştir", "Anlamı"),
  ], "Elif Lâm Mîm, Kâf Hâ Yâ Ayn Sâd, Kâf... 🔤\n\nKur'an'da 29 sure \"hurûf-ı mukattaa\" denilen kesik harflerle başlar. Anlamları hakkında alimler farklı görüşler bildirmiştir.", ["#hurufumukattaa"]),
  fact("isa-25-muhammed-4", "Kur'an'da adı en çok geçen peygamber", "Peygamberler tarihi", [
    hook("Kur'an'da adı en çok geçen peygamber kim?", ["EN ÇOK ADI", "GEÇEN PEYGAMBER"], ["PEYGAMBER"]),
    stat("Hz. Musa; adı tam yüz otuz altı kez geçiyor.", "136", "kez: Hz. Musa"),
    list("Hz. İbrahim altmış dokuz, Hz. İsa yirmi beş, Hz. Muhammed dört kez anılır.", "Diğerleri", ["Hz. İbrahim · 69", "Hz. İsa · 25", "Hz. Muhammed · 4"]),
    ayah("Saf suresinde ise Peygamberimiz, Ahmed adıyla müjdelenir.", "61:6", [17, 24], "…benden sonra gelecek, adı Ahmed olan bir elçiyi müjdeleyici olarak.", "Saf 61/6 · anlam"),
    text("Bir ismin az geçmesi, önemsiz olduğu anlamına gelmez.", "Az geçmek, önemsiz demek değil", "Not"),
  ], "Kur'an'da adı en çok geçen peygamber Hz. Musa'dır: 136 kez. 📖\n\nHz. İbrahim'in adı 69, Hz. İsa'nın 25, Hz. Muhammed'in 4 kez geçer; Saf suresinde ise Peygamberimiz \"Ahmed\" adıyla müjdelenir.", ["#peygamberler"]),
  fact("rahman-31-tekrar", "Rahmân suresinde 31 kez tekrar eden soru", "Kur'an'ın dilsel özellikleri", [
    hook("Bir surede tam otuz bir kez tekrarlanan bir soru var.", ["31 KEZ", "TEKRARLANAN SORU"], ["31"]),
    ayah("Rabbinizin nimetlerinden hangisini yalanlayabilirsiniz?", "55:13", [0, 4], "Rabbinizin nimetlerinden hangisini yalanlayabilirsiniz?", "Rahmân 55/13 · anlam"),
    stat("Rahmân suresinde bu ayet, yetmiş sekiz ayetin otuz birinde geçer.", "31", "kez Rahmân suresinde", "Surenin tamamı 78 ayet"),
    text("Sure nimetleri tek tek sayar ve araya bu soruyu yerleştirir.", "Nimetler sayılır, soru tekrarlanır", "Surenin akışı"),
  ], "\"Rabbinizin nimetlerinden hangisini yalanlayabilirsiniz?\" 🌸\n\nBu ayet Rahmân suresinin 78 ayetinden 31'inde tekrar eder. Sure nimetleri sayar ve araya bu soruyu yerleştirir.", ["#rahmansuresi"]),
  fact("alak-ilk-vahiy", "İlk inen ayetler: Oku!", "İslam tarihi", [
    hook("Tercih edilen görüşe göre vahiy tek bir emirle başladı: Oku!", ["İLK EMİR:", "OKU!"], ["OKU!"]),
    ayah("Yaratan Rabbinin adıyla oku!", "96:1", [0, 5], "Yaratan Rabbinin adıyla oku!", "Alak 96/1 · anlam"),
    stat("Alak suresinin ilk beş ayeti, ilk inen ayetler kabul edilir.", "5", "ayet: Alak 1-5", "Daha çok tercih edilen görüş"),
    text("Müddessir ya da Fâtiha'nın ilk indiğini söyleyen alimler de vardır.", "Başka görüşler de var", "Farklı görüşler", "Müddessir ve Fâtiha'yı ilk sayanlar"),
  ], "Daha çok tercih edilen görüşe göre Kur'an'ın ilk inen ayetleri Alak suresinin ilk beş ayetidir ve vahiy \"Oku!\" emriyle başlar. 📖\n\nMüddessir veya Fâtiha'nın ilk indiğini söyleyen görüşler de vardır.", ["#alaksuresi", "#ilkvahiy"]),
  fact("bakara-en-uzun-sure", "Kur'an'ın en uzun suresi: Bakara", "Kur'an'daki az bilinen ayrıntılar", [
    hook("Kur'an'ın en uzun suresinin adı neden İnek?", ["EN UZUN SURE", "NEDEN İNEK?"], ["İNEK?"]),
    stat("Bakara suresi iki yüz seksen altı ayetle en uzun suredir.", "286", "ayet: Bakara suresi", "Kur'an'ın en uzun suresi"),
    text("Bakara, Arapçada inek anlamına gelir.", "Bakara: inek", "Kelime anlamı"),
    ayah("Sure adını, Hz. Musa ile kavmi arasında geçen inek kıssasından alır.", "2:67", [0, 10], "Hani Musa kavmine: Allah size bir inek kesmenizi emrediyor, demişti.", "Bakara 2/67 · anlam"),
  ], "Kur'an'ın en uzun suresi 286 ayetle Bakara suresidir. 🐄\n\n\"Bakara\" Arapçada inek demektir; sure adını Hz. Musa ile kavmi arasında geçen inek kıssasından alır.", ["#bakarasuresi"]),
];

const write = (kind: string, list: unknown[]) => {
  const dir = join(P.content, "queue", kind);
  mkdirSync(dir, { recursive: true });
  list.forEach((sc, i) => {
    const name = `${String(i + 1).padStart(3, "0")}-${(sc as { angle: string; factId: string }).factId || (sc as { angle: string }).angle}.json`;
    writeFileSync(join(dir, name), JSON.stringify(sc, null, 2) + "\n");
  });
  console.log(`${kind}: ${list.length} senaryo`);
};
write("ad", ADS);
write("fact", FACTS);
