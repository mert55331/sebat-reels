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
        vo: "Kaynaklar açıklamada. Her gün bir bilgi için takip et.",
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

// Akış (35-50 sn): şaşırtan bilgi → 2D çizim/hikâye → kanıt (infografik, veriler Kur'an metninden hesaplanır)
//                 → ayetin kendi mesajı → izleyiciye dokunan kapanış. Duygu uydurulmaz; her mesaj ayetin anlamına dayanır.
const MERYEM_REFS = ["2:87", "2:253", "3:36", "3:37", "3:42", "3:43", "3:44", "3:45", "4:156", "4:157", "4:171", "5:17", "5:46", "5:72", "5:75", "5:78", "5:110", "5:112", "5:114", "5:116", "9:31", "19:16", "19:27", "19:34", "23:50", "33:7", "43:57", "57:27", "61:6", "61:14", "66:12"];
const grid = (vo: string, highlight: string[], label: string, sub = "") => ({ vo, visual: { type: "ayahGrid", highlight, label, sub } });
const bars = (vo: string, match: "noAllah" | "allahEveryAyah", label: string, sub = "") => ({ vo, visual: { type: "surahBars", match, highlight: [], label, sub } });
const counts = (vo: string, surah: number, label: string) => ({ vo, visual: { type: "ayahCounts", surah, word: "allah", label } });
const letters = (vo: string, ref: string, label: string) => ({ vo, visual: { type: "letters", ref, label } });
const art = (vo: string, a: string, headline = "", sub = "") => ({ vo, visual: { type: "illustration", art: a, headline, sub } });
const timeline = (vo: string, title: string, steps: string[]) => ({ vo, visual: { type: "timeline", title, steps } });

const FACTS = [
  fact("mucadele-her-ayet", "Derdini Allah'a anlatan kadın ve Mücâdele suresi", "Kur'an'daki az bilinen ayrıntılar", [
    hook("Bir kadın, kimseye anlatamadığı derdini Allah'a anlattı.", ["KİMSEYE", "ANLATAMADIĞI DERT"], ["DERT"]),
    art("Peygamberimize gelip eşinden yakındı; sonra derdini Allah'a açtı.", "ear", "Bir kadının şikâyeti"),
    ayah("Ve bir sure, şu sözle başladı: Allah, o kadının sözünü işitti.", "58:1", [0, 11], "Allah, eşi hakkında seninle tartışan ve Allah'a şikâyette bulunan kadının sözünü işitti.", "Mücâdele 58/1 · anlam"),
    bars("Bu sure, Kur'an'daki yüz on dört sure içinde, her ayetinde Allah adı geçen tek sure.", "allahEveryAyah", "Her ayetinde 'Allah' geçen sure", "114 sure içinde tek bir altın çubuk"),
    counts("Yirmi iki ayetin her birinde; toplam tam kırk kez.", 58, "Mücâdele: ayet ayet 'Allah'"),
    text("Kimseye söyleyemediğin derdini, O da işitiyor. Sadece anlat.", "O seni de işitiyor", "Sana"),
  ], "Bir kadın, kimseye anlatamadığı derdini Allah'a anlattı; ve bir sure \"Allah o kadının sözünü işitti\" diye başladı. 🤍\n\nMücâdele suresi, 22 ayetinin her birinde \"Allah\" adı geçen tek suredir; bu kısa surede toplam 40 kez geçer. 114 sureyi kodla tek tek taradık.\n\nKimseye söyleyemediğin derdini O da işitiyor.", ["#mücadelesuresi", "#dua"]),
  fact("meryem-34", "Hz. Meryem: unutulmak isteyen, unutulmayan", "Az bilinen isim ayrıntıları", [
    hook("Kur'an'da adıyla anılan tek kadın, en zor anında şöyle dedi:", ["ADIYLA ANILAN", "TEK KADIN"], ["TEK"]),
    art("Doğum sancısıyla, uzak bir yerde, bir hurma ağacının dibindeydi.", "palm", "Bir hurma ağacının dibinde", "Meryem 19/22-23"),
    ayah("Keşke bundan önce ölseydim de unutulup gitseydim.", "19:23", [5, 13], "Keşke bundan önce ölseydim de unutulup gitseydim!", "Meryem 19/23 · anlam"),
    text("Bu söz, Hz. İsa'nın annesi Hz. Meryem'e ait.", "Hz. Meryem", "Kim söyledi?", "Hz. İsa'nın annesi"),
    stat("Unutulmak isteyen o kadının adı, Kur'an'da tam otuz dört kez geçer.", "34", "kez adı geçiyor", "19. sure de onun adını taşır"),
    grid("Otuz bir ayette, on iki farklı surede; Kur'an'ın dört bir yanında.", MERYEM_REFS, "Adının geçtiği ayetler", "Her nokta bir ayet"),
    text("Bazen unutulduğunu sandığın an, en çok hatırlandığın andır.", "Unutulmadın", "Sana"),
  ], "Kur'an'da adıyla anılan tek kadın Hz. Meryem, en zor anında \"Keşke bundan önce ölseydim de unutulup gitseydim\" dedi (Meryem 19/23). 🤍\n\nOysa adı Kur'an'da tam 34 kez, 31 ayette ve 12 farklı surede geçer; 19. sure de onun adını taşır.\n\nBazen unutulduğunu sandığın an, en çok hatırlandığın andır.", ["#hzmeryem"]),
  fact("zeyd-tek-sahabi", "Adı Kur'an'da geçen tek sahabi bir zamanlar köleydi", "İslam tarihi", [
    hook("Kur'an'da adı geçen tek sahabi, bir zamanlar köleydi.", ["ADI GEÇEN TEK SAHABİ", "BİR ZAMANLAR KÖLEYDİ"], ["KÖLEYDİ"]),
    art("Henüz çocukken kaçırıldı ve Ukâz panayırında köle olarak satıldı.", "chain", "Çocukken kaçırıldı", "Zeyd bin Hârise"),
    timeline("Hz. Hatice onu Peygamberimize verdi. Yıllar sonra babası onu almaya geldi; ama Zeyd, Peygamberimizin yanında kalmayı seçti.", "Zeyd bin Hârise", ["Hz. Hatice'ye hediye edildi", "Peygamberimize verildi", "Babası onu almaya geldi", "O, Peygamberimizi seçti"]),
    text("Peygamberimiz onu azat etti ve evlat edindi.", "Azat edildi, evlat edinildi", "Sonra"),
    ayah("Ve adı, Kur'an'a geçen tek sahabe adı oldu; ayette ondan, Allah'ın nimet verdiği kişi diye söz edilir.", "33:37", [0, 8], "Allah'ın nimet verdiği, senin de iyilik ettiğin kişiye…", "Ahzâb 33/37 · anlam"),
    text("Allah katında üstünlük; soyda, makamda değil, takvadadır.", "Değer soyda değil, takvada", "Sana", "Hucurât 49/13"),
  ], "Kur'an'da adı geçen tek sahabi Zeyd bin Hârise, bir zamanlar köleydi. 📜\n\nÇocukken kaçırılıp Ukâz panayırında satıldı; Hz. Hatice onu Peygamberimize verdi. Yıllar sonra babası onu almaya geldiğinde, Zeyd Peygamberimizin yanında kalmayı seçti. Peygamberimiz onu azat etti ve evlat edindi. Ahzâb 33/37'de ondan \"Allah'ın nimet verdiği, senin de iyilik ettiğin kişi\" diye söz edilir.\n\n\"Allah katında en üstününüz, takvaca en ileri olanınızdır.\" (Hucurât 49/13)", ["#sahabe", "#islamtarihi"]),
  fact("rahman-allah-gecmez", "Rahmân suresi: 'Allah' kelimesi yok, nimetler var", "Kur'an'daki az bilinen ayrıntılar", [
    hook("Bu surede Allah kelimesi bir kez bile geçmez.", ["BU SUREDE", "'ALLAH' KELİMESİ", "HİÇ GEÇMEZ"], ["HİÇ"]),
    ayah("Rahmân suresi; adı, Allah'ın güzel isimlerinden biri.", "55:1", [0, 1], "Er-Rahmân (Çok merhametli olan).", "Rahmân 55/1 · anlam"),
    stat("Yetmiş sekiz ayet; ama Allah kelimesi bir kez bile yok.", "0", "kez 'Allah' kelimesi", "78 ayet kodla tek tek tarandı"),
    bars("Kur'an'da böyle tam yirmi dokuz sure var.", "noAllah", "'Allah' kelimesi geçmeyen sureler", "Altın çubuklar · 114 sure"),
    list("Bunun yerine sure; Kur'an'ı öğretmeyi, konuşmayı, güneşi, ayı ve denizleri tek tek sayar.", "Surede sayılan nimetlerden", ["Kur'an'ı öğretmesi", "Konuşmayı öğretmesi", "Güneş ve ay", "Denizler, inci ve mercan"]),
    ayah("Ve araya otuz bir kez şu soruyu koyar: Rabbinizin hangi nimetini yalanlayabilirsiniz?", "55:13", [0, 4], "Rabbinizin nimetlerinden hangisini yalanlayabilirsiniz?", "31 kez tekrar eder"),
    text("Peki sen bugün, kaç nimeti fark ettin?", "Bugün kaç nimeti fark ettin?", "Sana"),
  ], "Rahmân suresinde \"Allah\" kelimesi bir kez bile geçmez; Kur'an'da böyle 29 sure var. 🌸\n\nBunun yerine sure, Kur'an'ı ve konuşmayı öğretmesinden güneşe, aya ve denizlere kadar nimetleri tek tek sayar; araya 31 kez aynı soruyu koyar: \"Rabbinizin nimetlerinden hangisini yalanlayabilirsiniz?\"\n\nPeki sen bugün kaç nimeti fark ettin?", ["#rahmansuresi", "#şükür"]),
  fact("ramazan-tek-ay", "Adı geçen tek ay ve o ayetteki cümle", "Kur'an'daki az bilinen ayrıntılar", [
    hook("On iki aydan sadece birinin adı Kur'an'da geçer.", ["12 AYDAN", "SADECE BİRİ"], ["BİRİ"]),
    art("Ne Recep geçer, ne Şaban; Kur'an'da adı geçen tek bir ay var.", "crescent", "Tek bir ay"),
    ayah("O ay Ramazan; Kur'an'ın indirildiği ay olarak.", "2:185", [0, 6], "Ramazan ayı, içinde Kur'an'ın indirildiği aydır.", "Bakara 2/185 · anlam"),
    grid("Altı bin iki yüz otuz altı ayetin içinde, adı sadece bu ayette geçer.", ["2:185"], "6236 ayet içinde tek bir yer", "Her nokta bir ayet"),
    ayah("Ve aynı ayette şu cümle var: Allah sizin için kolaylık ister, zorluk istemez.", "2:185", [27, 35], "Allah sizin için kolaylık ister, zorluk istemez.", "Aynı ayetten"),
    text("Zorlandığın her an, bu cümleyi hatırla.", "Zorlandığında bunu hatırla", "Sana"),
  ], "Kur'an'da adı geçen tek ay Ramazan'dır; adı 6.236 ayet içinde yalnızca bir kez, Bakara 2/185'te geçer. 🌙\n\nVe aynı ayette şu cümle vardır: \"Allah sizin için kolaylık ister, zorluk istemez.\"\n\nZorlandığın her an bu cümleyi hatırla.", ["#ramazan"]),
  fact("28-harf-iki-ayet", "28 harfin buluştuğu ayet secde edenleri anlatır", "Kur'an'ın dilsel özellikleri", [
    hook("Arap alfabesinin bütün harfleri, sadece iki ayette bir araya gelir.", ["28 HARFİN", "HEPSİ", "TEK AYETTE"], ["28"]),
    grid("Altı bin iki yüz otuz altı ayeti tek tek taradık; sadece iki tanesi parlıyor.", ["3:154", "48:29"], "6236 ayet, tek tek tarandı", "Her nokta bir ayet"),
    letters("Biri Fetih suresinin son ayeti; yirmi sekiz harfin hepsi bu ayette.", "48:29", "Fetih 48/29: 28 harf"),
    text("Diğeri ise Âl-i İmrân suresinin yüz elli dördüncü ayeti.", "Âl-i İmrân 3/154", "İkinci ayet"),
    art("Ve bütün harflerin buluştuğu Fetih ayeti, secde eden insanları anlatır.", "mat", "Secde edenler"),
    ayah("Yüzlerinde secde izinden nişanları vardır.", "48:29", [18, 24], "Yüzlerinde secde izinden nişanları vardır.", "Fetih 48/29 · anlam"),
    text("Peki senin bugün, alnın secdeye değdi mi?", "Bugün secdeye kapandın mı?", "Sana"),
  ], "Arap alfabesinin 28 harfinin tamamı yalnızca iki ayette bir araya gelir: Âl-i İmrân 3/154 ve Fetih 48/29. 🔤 6.236 ayeti kodla tek tek taradık.\n\nFetih suresinin son ayeti secde edenleri anlatır: \"Yüzlerinde secde izinden nişanları vardır.\"\n\nPeki senin bugün alnın secdeye değdi mi?", ["#secde", "#namaz"]),
  fact("mekke-bir-kez", "Her gün yöneldiğin şehrin adı bir kez geçer", "İslam tarihi", [
    hook("Her gün yöneldiğin şehrin adı, Kur'an'da sadece bir kez geçer.", ["HER GÜN YÖNELDİĞİN", "ŞEHİR"], ["ŞEHİR"]),
    art("Dünyanın dört bir yanında milyonlarca insan, her namazda aynı noktaya döner.", "kaaba", "Dünyanın her yerinden tek yöne"),
    stat("Ama Mekke adı Kur'an'da yalnızca bir kez geçer; Fetih suresinde.", "1", "kez: Fetih 48/24"),
    grid("Bir kez de Bekke adıyla anılır.", ["3:96", "48:24"], "Mekke ve Bekke", "6236 ayet içinde iki nokta"),
    ayah("İnsanlar için kurulan ilk ev, Bekke'deki o mübarek evdir.", "3:96", [0, 10], "İnsanlar için kurulan ilk ev, Bekke'deki o mübarek ve âlemlere yol gösteren evdir.", "Âl-i İmrân 3/96 · anlam"),
    text("Ve sen her namazda, yüzünü oraya çeviriyorsun.", "Günde beş kez oraya dönüyorsun", "Sana"),
  ], "Her gün yöneldiğin şehrin adı, Kur'an'da yalnızca bir kez geçer: \"Mekke\" (Fetih 48/24). 🕋\n\nBir ayette de \"Bekke\" diye anılır: \"İnsanlar için kurulan ilk ev, Bekke'deki o mübarek evdir.\" (Âl-i İmrân 3/96)\n\nVe sen her namazda yüzünü oraya çeviriyorsun.", ["#mekke", "#kabe"]),
  fact("ebu-leheb-amca", "Peygamberin amcası bile: mal da akrabalık da yetmedi", "İslam tarihi", [
    hook("Peygamberimizin öz amcasının adı Kur'an'da geçer; ama övgüyle değil.", ["ÖZ AMCASININ", "ADI KUR'AN'DA"], ["AMCASININ"]),
    text("Ebû Leheb; Peygamberimizin amcası, ama ona en sert karşı çıkanlardan biri.", "Ebû Leheb", "Kim?"),
    ayah("Bir sure, onun adıyla başlar: Ebû Leheb'in iki eli kurusun.", "111:1", [0, 5], "Ebû Leheb'in iki eli kurusun; kurudu da.", "Tebbet 111/1 · anlam"),
    text("Vahiy sırasına göre, bir müşrikin adıyla anıldığı ilk ayetler bunlardır.", "Adıyla anılan ilk müşrik", "Tarihî not", "Vahiy sırasına göre"),
    ayah("Ve şöyle der: Ne malı ona fayda verdi, ne de kazandıkları.", "111:2", [0, 6], "Ne malı ona fayda verdi, ne de kazandıkları.", "Tebbet 111/2 · anlam"),
    text("Peygambere akraba olmak bile yetmedi; asıl olan kalpteki iman.", "Asıl olan kalpteki iman", "Sana"),
  ], "Peygamberimizin öz amcası Ebû Leheb'in adı Kur'an'da geçer; ama övgüyle değil. 📜\n\nTebbet suresi onun adıyla başlar ve vahiy sırasına göre bir müşrikin ilk kez adıyla anıldığı ayetlerdir: \"Ne malı ona fayda verdi, ne de kazandıkları.\" (111/2)\n\nPeygambere akraba olmak bile yetmedi; asıl olan kalpteki iman.", ["#tebbetsuresi"]),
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
