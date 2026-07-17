# N&T MikroTik HotSpot Dashboard

Dashboard จัดการ MikroTik HotSpot สร้างด้วย Next.js 16, TypeScript และ MySQL พร้อมชุด Captive Portal ภาษาไทยสำหรับ RouterOS

## ฟีเจอร์ที่พร้อมใช้งาน

- Dashboard สถานะ Router, CPU, Memory, Uptime, Interfaces และ Traffic
- จัดการบัญชี HotSpot: เพิ่มและลบผู้ใช้ กำหนด profile และ limit-uptime
- ดู Active Sessions และสั่ง disconnect
- สร้าง Voucher เป็นชุดและบันทึกลง MySQL
- Packages, Routers, Audit Logs และ Settings UI
- Admin authentication ด้วย HTTP-only JWT cookie และ bcrypt
- Demo mode สำหรับพรีวิวโดยไม่ต้องมี Router/MySQL
- ชุดหน้า `login`, `status`, `logout`, `alogin`, `error` สำหรับ MikroTik HotSpot
- Dockerfile และ Docker Compose สำหรับ deploy

## เริ่มใช้งานในเครื่อง

```bash
npm install
npm run dev
```

เปิด `http://localhost:3000` แล้วเข้าสู่ระบบด้วย `admin@local.test` / `admin123` ค่าเริ่มต้นเปิด `DEMO_MODE=true` จึงยังไม่เขียนข้อมูลลง Router จริง

## เชื่อม MikroTik เครื่องปัจจุบัน

ตรวจพบอุปกรณ์ที่ `192.168.200.1` เป็น RouterOS `6.49` และเปิด API ports `8728/8729` อยู่ รุ่นนี้ยังไม่มี RouterOS REST API จึงใช้ RouterOS sentence API โดยตรง

สร้าง user เฉพาะสำหรับ Dashboard ผ่าน Terminal ใน WinBox (เปลี่ยนรหัสผ่านและ IP ของ server ให้ตรงกับระบบจริง):

```routeros
/user group add name=dashboard policy=api,read,write,test
/user add name=dashboard group=dashboard password="CHANGE_TO_A_LONG_RANDOM_PASSWORD" address=192.168.200.250/32
/ip service set api disabled=no port=8728 address=192.168.200.250/32
```

จากนั้นแก้ `.env`:

```env
DEMO_MODE="false"
MIKROTIK_HOST="192.168.200.1"
MIKROTIK_PORT="8728"
MIKROTIK_TLS="false"
MIKROTIK_USERNAME="dashboard"
MIKROTIK_PASSWORD="รหัสผ่านที่ตั้งไว้"
```

แนะนำใช้ API-SSL (`8729`) และจำกัด `address` ให้รับเฉพาะ IP ของ Dashboard เท่านั้น ห้ามเปิด port `8728` ตรงออก Internet

## ตั้งค่า MySQL

```bash
mysql -u root -p mikrotik_hotspot < database/schema.sql
npm run db:init
```

ตั้ง `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` ใน `.env` ก่อนรัน `db:init`

## Deploy ด้วย Docker

1. คัดลอก `.env.example` เป็น `.env`
2. เปลี่ยน `AUTH_SECRET`, รหัส MySQL, admin password และ RouterOS credentials
3. ให้ server มองเห็น IP ของ MikroTik ผ่าน LAN หรือ VPN
4. รัน `docker compose up -d --build`
5. รัน `docker compose exec dashboard npm run db:init` เพื่อสร้าง admin

ถ้า deploy บน VPS ภายนอก VPS จะเข้า `192.168.200.1` ไม่ได้โดยตรง ต้องเชื่อม site-to-site VPN ก่อน สำหรับ RouterOS 6.49 ใช้ L2TP/IPsec หรือ SSTP ได้; ทางที่ดูแลง่ายกว่าในระยะยาวคืออัปเกรด RouterOS 7 แล้วใช้ WireGuard

## ติดตั้งหน้า Login WiFi

ดูขั้นตอนใน [`mikrotik-hotspot/README.md`](mikrotik-hotspot/README.md) และ backup โฟลเดอร์ HotSpot เดิมก่อนอัปโหลดทุกครั้ง โดยต้องเก็บ `md5.js` เดิมไว้เพื่อรองรับ HTTP-CHAP

## โครงสร้างสำคัญ

- `app/` — หน้า Next.js และ API routes
- `components/DashboardClient.tsx` — Dashboard UI
- `lib/routeros/` — RouterOS 6/7 API client และ service
- `database/schema.sql` — MySQL schema
- `mikrotik-hotspot/` — Captive Portal พร้อมอัปโหลด

## Security checklist ก่อน Production

- ตั้ง `DEMO_MODE=false`
- เปลี่ยน `AUTH_SECRET`, admin password และ MySQL passwords ทั้งหมด
- ใช้ HTTPS reverse proxy (Caddy/Nginx/Cloudflare)
- จำกัด RouterOS API ด้วย source IP/VPN และ firewall
- ใช้ RouterOS user แยกจาก `admin`
- สำรอง config RouterOS และ MySQL ก่อนเปลี่ยนระบบจริง
