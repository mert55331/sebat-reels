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

const FACTS = [
  fact("28-harf-iki-ayet", "28 harfin hepsini içeren iki ayet", "Kur'an'ın dilsel özellikleri", [
    hook("Kur'an'da Arap alfabesinin bütün harflerini içeren sadece iki ayet var.", ["28 HARFİN", "HEPSİ", "TEK AYETTE"], ["28"]),
    stat("Altı bin iki yüz otuz altı ayeti tek tek taradık: yalnızca iki tanesinde yirmi sekiz harfin hepsi var.", "2", "ayet, 6236 ayet içinde", "Kodla tek tek tarandı"),
    ayah("Biri Fetih suresinin son ayeti: Muhammed, Allah'ın elçisidir diye başlar.", "48:29", [0, 3], "Muhammed, Allah'ın elçisidir…", "Fetih 48/29 · anlam"),
    text("Diğeri Âl-i İmrân suresinin yüz elli dördüncü ayeti.", "Âl-i İmrân 3/154", "İkinci ayet"),
  ], "Arap alfabesinin 28 harfinin tamamını içeren yalnızca iki ayet var. 🔤\n\nKur'an'daki 6.236 ayeti kodla tek tek taradık: 28 harfin hepsi yalnızca Âl-i İmrân 3/154 ve Fetih 48/29'da birlikte geçiyor.", ["#arapça"]),
  fact("rahman-allah-gecmez", "Rahmân suresinde 'Allah' kelimesi geçmez", "Kur'an'daki az bilinen ayrıntılar", [
    hook("Adı Rahmân olan surede, Allah kelimesi bir kez bile geçmez.", ["RAHMÂN SURESİNDE", "BİR KELİME", "HİÇ YOK"], ["HİÇ"]),
    ayah("Sure tek bir kelimeyle başlar: Er-Rahmân.", "55:1", [0, 1], "Er-Rahmân (Çok merhametli olan).", "Rahmân 55/1 · anlam"),
    stat("Yetmiş sekiz ayetin hiçbirinde Allah kelimesi geçmiyor.", "0", "kez 'Allah' kelimesi", "78 ayetin tamamı kodla tarandı"),
    stat("Üstelik bu özellikte tam yirmi dokuz sure var.", "29", "surede 'Allah' kelimesi geçmez"),
  ], "Rahmân suresinde \"Allah\" kelimesi bir kez bile geçmez. 🌸\n\nSure \"Er-Rahmân\" ismiyle başlar; 78 ayetin hiçbirinde \"Allah\" kelimesi yoktur. Kur'an'da bu özellikte 29 sure bulunur.", ["#rahmansuresi"]),
  fact("mucadele-her-ayet", "Her ayetinde 'Allah' geçen tek sure", "Kur'an'daki az bilinen ayrıntılar", [
    hook("Her bir ayetinde Allah kelimesi geçen tek bir sure var.", ["HER AYETİNDE", "AYNI KELİME"], ["HER"]),
    text("Mücâdele suresi; yirmi iki ayetin hepsinde Allah kelimesi geçer.", "Mücâdele suresi", "Cevap", "22 ayetin hepsinde"),
    stat("Bu kısacık surede toplam kırk kez geçiyor.", "40", "kez 'Allah' kelimesi", "Kodla tek tek sayıldı"),
    ayah("Sure şöyle başlar: Allah, seninle tartışan kadının sözünü işitti.", "58:1", [0, 6], "Allah, (eşi hakkında) seninle tartışan kadının sözünü işitti.", "Mücâdele 58/1 · anlam"),
  ], "Kur'an'da her ayetinde \"Allah\" kelimesi geçen tek sure Mücâdele suresidir. ✨\n\n22 ayetin hepsinde geçer; surede toplam 40 kez yer alır. 114 sureyi kodla tek tek taradık.", ["#mücadelesuresi"]),
  fact("ramazan-tek-ay", "Kur'an'da adı geçen tek ay", "Kur'an'daki az bilinen ayrıntılar", [
    hook("Kur'an'da on iki ayın sadece birinin adı geçer.", ["12 AYDAN", "SADECE BİRİ"], ["BİRİ"]),
    text("O ay Ramazan.", "Ramazan", "Cevap"),
    stat("Adı Kur'an'da yalnızca bir kez, Bakara suresinin yüz seksen beşinci ayetinde geçer.", "1", "kez: Bakara 2/185"),
    ayah("Ramazan ayı, Kur'an'ın indirildiği aydır.", "2:185", [0, 6], "Ramazan ayı, içinde Kur'an'ın indirildiği aydır.", "Bakara 2/185 · anlam"),
  ], "Kur'an'da adı geçen tek ay Ramazan'dır. 🌙\n\nAdı yalnızca bir kez, Bakara suresinin 185. ayetinde geçer: \"Ramazan ayı, içinde Kur'an'ın indirildiği aydır.\"", ["#ramazan"]),
  fact("ebu-leheb-amca", "Kur'an'da adıyla anılan amca", "İslam tarihi", [
    hook("Peygamberimizin öz amcasının adı Kur'an'da geçer; ama övgüyle değil.", ["ÖZ AMCASININ", "ADI KUR'AN'DA"], ["AMCASININ"]),
    text("Ebû Leheb; Peygamberimizin amcası ve en sert muhaliflerinden biri.", "Ebû Leheb", "Cevap"),
    ayah("Tebbet suresi şöyle başlar: Ebû Leheb'in iki eli kurusun.", "111:1", [0, 5], "Ebû Leheb'in iki eli kurusun; kurudu da.", "Tebbet 111/1 · anlam"),
    text("Vahiy sırasına göre, bir müşrikin ilk kez adıyla anıldığı ayetler bunlardır.", "Adıyla anılan ilk müşrik", "Tarihî not"),
  ], "Peygamberimizin öz amcası Ebû Leheb'in adı Kur'an'da geçer. 📜\n\nTebbet suresi onun hakkındadır ve vahiy sırasına göre bir müşrikin ilk kez adıyla anıldığı ayetlerdir.", ["#islamtarihi", "#tebbetsuresi"]),
  fact("gun-365-dogru-mu", "'Gün kelimesi 365 kez geçer' doğru mu?", "Kur'an'daki dikkat çekici sayısal örüntüler", [
    hook("Kur'an'da gün kelimesi tam üç yüz altmış beş kez mi geçiyor?", ["365 KEZ 'GÜN'", "DOĞRU MU?"], ["DOĞRU"]),
    text("İnternette çok paylaşılıyor; biz de tek tek saydık.", "Tek tek saydık", "İddia"),
    stat("Tekil gün kelimesini saydığımızda üç yüz kırk sekiz çıkıyor.", "348", "kez tekil 'yevm'", "Ön ekleriyle birlikte sayıldı"),
    text("Hangi biçimlerin sayıldığına göre sonuç değişiyor; bu yüzden kesin bir sayı vermek doğru değil.", "Sonuç yönteme göre değişiyor", "Sonuç"),
  ], "\"Kur'an'da 'gün' kelimesi 365 kez geçer\" iddiasını duydun mu? 🔍\n\nTanzil Kur'an metni üzerinde tek tek saydık: tekil \"yevm\" biçimleri ön ekleriyle 348 kez geçiyor. Hangi biçimlerin sayıldığına göre sonuç değiştiği için bunu kesin bir sayısal mucize olarak sunmak doğru değil.", ["#doğrumu"]),
  fact("zeyd-tek-sahabi", "Kur'an'da adı geçen tek sahabi", "İslam tarihi", [
    hook("Binlerce sahabe arasından sadece birinin adı Kur'an'da geçer.", ["BİNLERCE SAHABE", "SADECE BİRİ"], ["BİRİ"]),
    text("Zeyd bin Hârise; Peygamberimizin evlatlığı.", "Zeyd bin Hârise", "Cevap", "Hz. Peygamber'in azatlı kölesi ve evlatlığı"),
    stat("Adı yalnızca bir kez, Ahzâb suresinin otuz yedinci ayetinde geçer.", "1", "kez: Ahzâb 33/37", "Kur'an'da adı geçen tek sahabi"),
  ], "Kur'an'da adı geçen tek sahabi Zeyd bin Hârise'dir. 📜\n\nHz. Peygamber'in azatlı kölesi ve evlatlığı olan Zeyd'in adı, Ahzâb suresinin 37. ayetinde geçer.", ["#sahabe"]),
  fact("mekke-bir-kez", "Mekke'nin adı yalnızca bir kez geçer", "İslam tarihi", [
    hook("Kur'an'da Mekke kelimesi kaç kez geçer dersin?", ["MEKKE", "KAÇ KEZ GEÇER?"], ["KAÇ"]),
    stat("Sadece bir kez: Fetih suresinin yirmi dördüncü ayetinde.", "1", "kez: Fetih 48/24"),
    ayah("Bir ayette ise Bekke adıyla anılır: İnsanlar için kurulan ilk ev, Bekke'dekidir.", "3:96", [0, 8], "İnsanlar için kurulan ilk ev, Bekke'deki o mübarek evdir.", "Âl-i İmrân 3/96 · anlam"),
  ], "\"Mekke\" adı Kur'an'da yalnızca bir kez geçer (Fetih 48/24). 🕋\n\nÂl-i İmrân 3/96'da ise \"Bekke\" adıyla anılır: \"İnsanlar için kurulan ilk ev, Bekke'deki o mübarek evdir.\"", ["#mekke", "#kabe"]),
  fact("meryem-34", "Kur'an'da adıyla anılan tek kadın", "Az bilinen isim ayrıntıları", [
    hook("Kur'an'da adı geçen tek bir kadın var.", ["ADI GEÇEN", "TEK KADIN"], ["TEK"]),
    text("Hz. Meryem; Hz. İsa'nın annesi.", "Hz. Meryem", "Cevap"),
    stat("Adı tam otuz dört kez geçiyor; bir sure de onun adını taşıyor.", "34", "kez adı geçiyor", "19. sure: Meryem suresi"),
  ], "Kur'an'da adıyla anılan tek kadın Hz. Meryem'dir. 🤍\n\nAdı Kur'an'da 34 kez geçer; 19. sure de onun adını taşır.", ["#hzmeryem"]),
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
