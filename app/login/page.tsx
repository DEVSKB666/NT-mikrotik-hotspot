import { redirect } from "next/navigation";
import { readSession } from "@/lib/auth";
import LoginForm from "./LoginForm";
import { RadioTower, ShieldCheck, Wifi } from "lucide-react";

export default async function LoginPage() {
  if (await readSession()) redirect("/dashboard");
  return (
    <main className="login-page">
      <section className="login-visual">
        <div className="brand"><span className="brand-mark"><Wifi size={23} /></span><span>N&T WiFi Control</span></div>
        <div className="login-copy">
          <span className="login-kicker">Smart network operations</span>
          <h1>WiFi ที่ดี<br />เริ่มจากการจัดการที่ง่าย</h1>
          <p>ดูแลผู้ใช้งาน แพ็กเกจ Voucher และสถานะ MikroTik ทั้งหมดจากหน้าจอเดียว — ชัดเจน รวดเร็ว และปลอดภัย</p>
        </div>
        <div className="login-status">
          <span><i /> RouterOS ready</span>
          <span><ShieldCheck size={15} /> Secure admin</span>
          <span><RadioTower size={15} /> Live monitoring</span>
        </div>
      </section>
      <section className="login-panel"><LoginForm /></section>
    </main>
  );
}
