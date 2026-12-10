# AI Multfilm Studio

## Muhim
Bu loyiha oddiy Canvas animatsiyasi emas: backend Hugging Face Inference Providers orqali har bir sahna uchun video generatsiya qilishga urinadi, OvozAI esa siz kiritgan matnni aynan erkak ovozida o‘qiydi. Hugging Face video provayderlari pullik bo‘lishi yoki akkaunt billingini talab qilishi mumkin. Tokenning o‘zi bepul video daqiqalarini kafolatlamaydi.

## Render'ga joylash
1. ZIP faylni oching.
2. Papkadagi barcha fayllarni GitHub repository'ga yuklang.
3. Render'da **New + → Web Service** tanlang va repository'ni ulang.
4. Runtime: Node. Build Command: `npm install`. Start Command: `npm start`.
5. Environment Variables bo‘limiga quyidagilarni qo‘shing:
   - `HF_TOKEN` = Hugging Face token
   - `OVOZAI_API_KEY` = OvozAI API kaliti
   - `HF_VIDEO_MODEL` = `Wan-AI/Wan2.2-TI2V-5B`
   - `HF_PROVIDER` = `fal-ai`
6. Deploy qiling va saytni oching.

## Lokal ishga tushirish
Node.js 20+ o‘rnating. Terminalda:
```bash
npm install
```
`.env.example` faylidan `.env` nusxa oling va ichiga kalitlarni joylang:
```bash
npm start
```
So‘ng `http://localhost:3000` ni oching.

## Ishlash tartibi
- G‘oya: sahnalar mazmuni uchun kontekst.
- Ovoz matni: OvozAI aynan shu matnni o‘qiydi; server matnni o‘zgartirmaydi.
- Har bir sahna uchun alohida text-to-video so‘rovi yuboriladi.
- FFmpeg videolarni birlashtirib, MP3 ovozni qo‘shadi.

## Cheklovlar
- Birinchi sinovda 1 ta sahnani tanlang.
- Video generatsiyasi sekin bo‘lishi mumkin. Render free instance so‘rovni kutish vaqtida to‘xtatishi yoki timeout berishi mumkin.
- Agar HF provayder/model uchun billing yoki kredit talab qilsa, HF billingni sozlash kerak bo‘ladi.
- `Wan-AI/Wan2.2-TI2V-5B` va `fal-ai` provider hozirgi Hugging Face text-to-video hujjatlaridagi misolga asoslangan; hisobingizdagi mavjudlik va narxni HF Inference Providers sahifasidan tekshiring.
- Hozircha avtomatik subtitr yo‘q. Keyingi bosqichda subtitr va sahna rejalashtirishni kuchaytirish mumkin.

## API kalitlari
`.env` faylini GitHub'ga yuklamang. Kalitlarni faqat Render Environment Variables'da saqlang. Agar kalit oshkor bo‘lsa, uni darhol bekor qilib yangisini yarating.
