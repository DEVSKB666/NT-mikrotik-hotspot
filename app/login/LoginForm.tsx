"use client";

import { useState } from "react";
import { ArrowRight, LockKeyhole, Mail } from "lucide-react";
import { useRouter } from "next/navigation";

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@local.test");
  const [password, setPassword] = useState("admin123");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setLoading(true); setError("");
    const response = await fetch("/api/auth/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password }) });
    const result = await response.json();
    if (!response.ok) { setError(result.error || "เข้าสู่ระบบไม่สำเร็จ"); setLoading(false); return; }
    router.push("/dashboard"); router.refresh();
  }

  return (
    <div className="login-card">
      <span className="eyebrow">Administrator portal</span>
      <h2>ยินดีต้อนรับกลับ</h2>
      <p>เข้าสู่ระบบเพื่อจัดการเครือข่ายของคุณ</p>
      <form onSubmit={submit}>
        {error && <div className="form-error">{error}</div>}
        <div className="field"><label>อีเมล</label><div className="input-wrap"><Mail size={17} /><input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required /></div></div>
        <div className="field"><label>รหัสผ่าน</label><div className="input-wrap"><LockKeyhole size={17} /><input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required /></div></div>
        <button className="primary-btn" disabled={loading}>{loading ? "กำลังตรวจสอบ..." : "เข้าสู่ Dashboard"}<ArrowRight size={17} /></button>
      </form>
      <div className="demo-note"><strong>โหมดตัวอย่าง:</strong> ใช้ admin@local.test / admin123 ก่อนเชื่อม MySQL และเปลี่ยน <code>DEMO_MODE=false</code> เมื่อตั้งค่า RouterOS เรียบร้อย</div>
    </div>
  );
}
