# MikroTik HotSpot Portal

ชุดไฟล์นี้ใช้กับ RouterOS HotSpot servlet โดยตรง และรองรับ HTTP-CHAP

1. เปิด `Files` ใน WinBox แล้วดาวน์โหลดโฟลเดอร์ `hotspot` เดิมเก็บเป็น backup
2. อัปโหลด `login.html`, `status.html`, `logout.html`, `alogin.html`, `error.html` และ `portal.css` ไปทับไฟล์ในโฟลเดอร์ HotSpot
3. **เก็บ `md5.js` เดิมของ MikroTik ไว้ในโฟลเดอร์เดียวกัน** เพราะหน้า login เรียกใช้ไฟล์นี้เมื่อ profile ใช้ HTTP-CHAP
4. ทดสอบจากอุปกรณ์ที่ยังไม่ login โดยเปิดหน้าต่าง Private/Incognito

หากต้องการใช้โฟลเดอร์ใหม่ ให้ clone โฟลเดอร์ `hotspot` เดิมทั้งชุดก่อน แล้วตั้งค่า:

```routeros
/ip hotspot profile set [find name="hsprof1"] html-directory=hotspot-modern
```

ชื่อ profile (`hsprof1`) และชื่อ directory ต้องปรับให้ตรงกับอุปกรณ์จริง
