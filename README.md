# mylove-web

โครงเว็บเซอร์ไพรส์ (ดูแผนทั้งหมดใน BRIEF.md)

## เริ่มใช้งาน
1. แตกไฟล์ แล้วเปิดโฟลเดอร์นี้ใน VS Code
2. `npm install`
3. `npm run dev` แล้วเปิดลิงก์ Local ที่ขึ้นมา (ค่าเริ่มต้นเปิดเฉพาะเครื่องนี้)
   หากทดสอบจากมือถือบน Wi-Fi บ้านที่ไว้ใจได้ ให้ใช้ `npm run dev -- --host`
   แล้วปิดเซิร์ฟเวอร์ทันทีเมื่อทดสอบเสร็จ ห้ามเปิดบน Wi-Fi สาธารณะ
4. เติม `?dev=1` ท้ายลิงก์ระหว่าง `npm run dev` เพื่อเปิดแผงทดสอบ (กระโดดฉาก, ปลดล็อกทุกประตู, รีเซ็ต) แผงนี้ไม่มีใน production
5. `npm test` รันชุดทดสอบระบบหลังบ้าน, `npm run build` สร้างเวอร์ชันขึ้นเว็บ

## Deploy เว็บทดสอบด้วย Vercel
1. ตรวจเนื้อหาและไฟล์ใน `src/data/` กับ `public/` ก่อนส่งขึ้น GitHub ไฟล์ใน repo และเว็บที่ deploy จะเข้าถึงได้ตามสิทธิ์ของแต่ละบริการ
2. สร้าง repository ใหม่บน GitHub และเลือก **Private**. อย่าให้ GitHub สร้าง README เพิ่ม เพราะโปรเจกต์นี้มีไฟล์อยู่แล้ว.
3. เปิด PowerShell ที่โฟลเดอร์โปรเจกต์ แล้วส่งโค้ดขึ้น repository (แทน `<account>` และ `<repo>` ด้วยค่าจริง):
   ```powershell
   git init -b main
   git add .
   git commit -m "Prepare private test deployment"
   git remote add origin https://github.com/<account>/<repo>.git
   git push -u origin main
   ```
   ถ้าโฟลเดอร์นี้เป็น Git repository อยู่แล้ว ให้ข้าม `git init -b main` และตรวจ `git status` ก่อน add/commit.
4. เข้า Vercel, เลือก **Add New → Project**, เชื่อม GitHub หากระบบถาม แล้วกด **Import** ที่ repository ส่วนตัวที่สร้างไว้.
5. ในการตั้งค่าโปรเจกต์ เลือก Framework Preset เป็น **Vite**, Root Directory เป็นโฟลเดอร์โปรเจกต์, Build Command เป็น `npm run build`, Output Directory เป็น `dist` และ Install Command เป็น `npm install`.
6. กด **Deploy**. เมื่อเสร็จ ให้เปิด URL ที่ Vercel ให้มา ตรวจฉากต่างๆ บนมือถือ และเปิด URL เดิมซ้ำในเบราว์เซอร์เดิมเพื่อทดสอบการจำความคืบหน้า.
7. เมื่อแก้โค้ดแล้ว push ไป `main` อีกครั้ง Vercel จะ build และ deploy เวอร์ชันใหม่.

ค่า `base` ใน `vite.config.js` ตั้งเป็น `/` สำหรับ deploy ที่ root ของโดเมนตามปกติ ถ้าจะโฮสต์ใต้ path เช่น `/mylove/` ให้เปลี่ยนเป็น `base: '/mylove/'` แล้วทดสอบลิงก์รูป, favicon และการโหลดหน้าโดยตรงใน path นั้นด้วย

หน้าเว็บมี `noindex, nofollow` และ `robots.txt` ปิดการเก็บข้อมูลของ crawler แต่สิ่งเหล่านี้ **ไม่ใช่ระบบล็อกอิน** และไม่ได้กันคนที่มี URL ไม่ให้เปิดเว็บ. ถ้าต้องจำกัดผู้ชม ให้เปิดการป้องกัน deployment/password ใน Vercel ตามความสามารถของแผนบัญชีก่อนแชร์ลิงก์; GitHub Private ปกป้อง repository ไม่ได้ทำให้ URL ของ Vercel เป็นส่วนตัวโดยอัตโนมัติ.

### รีเซ็ตความคืบหน้าบนอุปกรณ์ทดสอบ
- Chrome/Edge บนคอมพิวเตอร์: เปิดเว็บ URL ที่ต้องการรีเซ็ต, เปิด Developer Tools → **Application** → **Local Storage** → เลือก origin ปัจจุบัน แล้วลบรายการ `mylove.progress.v1` จากนั้น reload หน้า. หรือใช้ Console:
  ```js
  localStorage.removeItem('mylove.progress.v1');
  location.reload();
  ```
- iPhone/iPad: Settings → Safari → Advanced → Website Data, ค้นหาโดเมนที่ทดสอบแล้วลบข้อมูลของโดเมนนั้น. วิธีนี้อาจลบข้อมูลเว็บอื่นของโดเมนเดียวกันด้วย.
- ความคืบหน้าผูกกับ browser และ origin: URL ของ Vercel Preview, Production และ custom domain อาจเก็บแยกกัน. ใน production `?dev=1` ไม่เปิดแผงหรือรีเซ็ตข้อมูล.
- หาก browser ปิดกั้น `localStorage`, เว็บยังเล่นได้ แต่ความคืบหน้าจะอยู่แค่ในหน่วยความจำของหน้าและเริ่มใหม่เมื่อปิดหรือ reload.

## ใส่เนื้อหาจริง
- `src/data/story.json` ข้อความบูตและทางเดิน, รายการประตู และข้อความควบคุมเสียง
- `src/data/doors/*.json` แชทแต่ละประตู (ขีดดำ: `"redacted": true` กู้ได้ด้วยการลูบ แตะค้าง หรือคีย์บอร์ด; ตัวเลือก: `"from": "choice"`)
- `src/data/finale.json` จดหมายฉากสุดท้าย; `finalePhoto` เป็นตัวเลือกสำหรับรูปและป้ายชื่อเฉลย (`file`, `alt`, `width`, `height`, `initialLabel`) และ `returnLabel` เป็นข้อความปุ่มกลับ
- `public/photos/` รูปของมีโช, `public/audio/theme.mp3` เพลง
- รูปทางเดิน 3 รูปแรกตั้งค่าที่ `src/data/story.json` ใน `photos`
  (แก้ `file`, `alt`, `width`, `height` ให้ตรงไฟล์ใน `public/`)
  ใช้ไฟล์ JPEG/WebP ด้านยาวไม่เกิน 1200px และไม่เกิน 200KB;
  `photo-4.jpg` สำรองไว้สำหรับฉากเฉลยท้ายเรื่อง
- ข้อความที่ขึ้นต้น [ตัวอย่าง] คือของปลอม ค้นหาคำนี้ใน src/data เพื่อดูว่ายังเหลือที่ไหน
- เพิ่มประตู: สร้างไฟล์ใน doors/ แล้วเพิ่มบรรทัดใน story.json (`npm test` จะตรวจรูปแบบให้)
