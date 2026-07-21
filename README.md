# N&T MikroTik HotSpot Dashboard

ระบบจัดการ MikroTik HotSpot ด้วย Next.js 16, TypeScript และ MySQL พร้อม Captive Portal ภาษาไทยและการสมัครสมาชิกฟรี

## ฟีเจอร์

- Dashboard อ่าน Router, CPU, Memory, Uptime, Interfaces และ WAN Traffic จริงทุก 5 วินาที
- จัดการบัญชี HotSpot: เพิ่ม ลบ เปิด/ระงับ และส่งออก CSV
- ดู Active Sessions และสั่ง Disconnect
- CRUD แพ็กเกจ RouterOS User Profile: Rate limit, Session timeout, Idle timeout และ Shared users
- สร้าง ดู ส่งออก และลบ Vouchers ที่บันทึกใน MySQL และ MikroTik
- Audit Logs จริง พร้อมส่งออก CSV
- Captive Portal สมัครสมาชิกฟรีและ Login อัตโนมัติด้วย HTTP-CHAP
- Free Plan แก้เวลารวม ความเร็ว Session timeout จำนวนอุปกรณ์ และ Data limit จาก Dashboard
- เก็บชื่อ เบอร์โทร MAC และบัญชีของสมาชิกใน MySQL โดยไม่เก็บรหัส HotSpot แบบสุ่มในฐานข้อมูล
- Docker deployment พร้อม migration ฐานข้อมูลอัตโนมัติ

## เริ่มระบบในเครื่อง

1. คัดลอก `.env.example` เป็น `.env` และเปลี่ยน secret/password ทุกค่า
2. เปิด MySQL ด้วย `docker compose up -d mysql`
3. รัน `npm run db:migrate` และ `npm run db:init`
4. รัน `npm run dev`
5. เปิด `http://localhost:3000`

## ค่า MikroTik ปัจจุบัน

- RouterOS API: `192.168.10.1:8728`
- HotSpot: `nt-wifi-hotspot`
- HotSpot เดิม: `WIFI-IOT`, VLAN 10, `192.168.10.0/24`
- เครือข่ายเป้าหมาย: `CLIENT`, VLAN 200, `192.168.200.0/24`
- Free profile: `free-wifi`, ค่าเริ่มต้น 2 ชั่วโมง, 5M/5M, Session ละ 1 ชั่วโมง

บัญชี API ควรใช้ group ที่มี `read`, `write`, `test`, `api` และ Allowed Address ต้องรวม IP/subnet ของเครื่อง Dashboard ทั้งในวง 10 และวง 200 ระหว่างย้ายระบบ ห้ามเปิด API 8728 ออก Internet

## Captive Portal

ไฟล์สำหรับ MikroTik อยู่ใน `mikrotik-hotspot/` และต้องเก็บ `md5.js` เดิมไว้ หน้า `login.html` เรียก API สมัครสมาชิกที่:

`http://192.168.10.252:3000/api/public/register`

ก่อน Deploy production ให้เปลี่ยน URL นี้เป็น HTTPS domain จริงของ Dashboard แล้วอัปโหลด `login.html` และ `portal.css` ใหม่ จากนั้นเพิ่ม domain/IP ของ Dashboard ใน WinBox > IP > HotSpot > Walled Garden เพื่อให้ผู้ใช้ที่ยังไม่ Login เข้าถึง API สมัครสมาชิกได้

SSID สำหรับ Free WiFi ต้องตั้ง Security เป็น Open/No Security ที่ Access Point การยืนยันตัวตนจะทำที่ Captive Portal แทน WPA password

## Deploy ด้วย Docker

1. Server ต้องเชื่อมถึง MikroTik ผ่าน LAN หรือ site-to-site VPN
2. ตั้งค่า `.env` โดยใช้ HTTPS domain ใน `APP_URL` และ strong secrets
3. รัน `docker compose up -d --build`
4. ตรวจ `docker compose ps` และเปิด `https://your-domain/api/health`
5. วาง Reverse Proxy เช่น Caddy/Nginx หน้า port 3000 และเปิดเฉพาะ 80/443
6. จำกัด MikroTik API ให้รับเฉพาะ private IP ของ Server/VPN
7. เปลี่ยน URL ใน Captive Portal เป็น domain production แล้วอัปโหลด Portal อีกครั้ง

VPS ทั่วไปจะเข้า IP private ของ MikroTik ไม่ได้โดยตรง จึงต้องมี VPN ระหว่าง Server กับสถานที่ติดตั้ง Router ก่อน สำหรับ RouterOS 6.49 สามารถใช้ L2TP/IPsec หรือ SSTP; หากอัปเกรด RouterOS 7 แนะนำ WireGuard

## Security

- `.env` ถูก ignore และห้าม commit
- ใช้ HTTPS ใน production
- Public registration จำกัดจำนวนคำขอต่อ MAC/IP และหนึ่งบัญชีต่อ MAC
- รหัส HotSpot ของสมาชิกสร้างซ้ำได้ด้วย HMAC จาก secret และไม่ถูกบันทึกลง MySQL
- สำรอง Router และ MySQL ก่อนเปลี่ยน VLAN หรือ deploy รุ่นใหม่
