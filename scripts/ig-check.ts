// Instagram bağlantısını test et (hiçbir şey paylaşmaz): npm run ig:check
import { checkAccount } from "./lib/instagram";

checkAccount()
  .then(({ me, limit }) => {
    console.log("Hesap:", me);
    console.log("Paylaşım kotası:", JSON.stringify(limit));
    if (me.account_type && !["BUSINESS", "MEDIA_CREATOR", "CREATOR"].includes(String(me.account_type)))
      console.log("! Hesap Business/Creator değil görünüyor — Reels API için profesyonel hesap gerekir.");
  })
  .catch((e) => {
    console.error("Bağlantı başarısız:", e.message);
    process.exit(1);
  });
