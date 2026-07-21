"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  Bell,
  Box,
  Cable,
  ChevronRight,
  CircleGauge,
  Clock3,
  Copy,
  Download,
  FileClock,
  Gauge,
  Gift,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  MoreHorizontal,
  Package,
  Plus,
  Power,
  RadioTower,
  RefreshCw,
  Router as RouterIcon,
  Search,
  Settings,
  ShieldCheck,
  Signal,
  Smartphone,
  TicketCheck,
  Trash2,
  Upload,
  UserRoundPlus,
  UsersRound,
  Wifi,
  X,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DashboardData, HotspotProfile, HotspotUser } from "@/lib/types";
import type { SessionUser } from "@/lib/auth";

type Props = {
  initialData: DashboardData;
  section: string;
  admin: SessionUser;
  connectionError?: string;
};

const nav = [
  { id: "overview", label: "ภาพรวม", icon: LayoutDashboard },
  { id: "users", label: "ผู้ใช้งาน", icon: UsersRound },
  { id: "sessions", label: "ออนไลน์ตอนนี้", icon: Activity },
  { id: "packages", label: "แพ็กเกจ", icon: Package },
  { id: "vouchers", label: "Vouchers", icon: TicketCheck },
  { id: "routers", label: "อุปกรณ์เครือข่าย", icon: RouterIcon },
  { id: "logs", label: "บันทึกระบบ", icon: FileClock },
  { id: "settings", label: "ตั้งค่า", icon: Settings },
];

const formatBytes = (value: number) => {
  if (!value) return "0 MB";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.min(
    Math.floor(Math.log(value) / Math.log(1024)),
    units.length - 1,
  );
  return `${(value / 1024 ** i).toFixed(i > 2 ? 1 : 0)} ${units[i]}`;
};

function downloadCsv(filename: string, rows: Array<Array<string | number>>) {
  const csv = rows.map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url; link.download = filename; link.click(); URL.revokeObjectURL(url);
}

export default function DashboardClient({
  initialData,
  section,
  admin,
  connectionError,
}: Props) {
  const router = useRouter();
  const [data, setData] = useState(initialData);
  const [sidebar, setSidebar] = useState(false);
  const [modal, setModal] = useState<"user" | "edit-user" | "voucher" | "package" | null>(null);
  const [selectedPackage, setSelectedPackage] = useState<HotspotProfile | null>(null);
  const [selectedUser, setSelectedUser] = useState<HotspotUser | null>(null);
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let mounted = true;
    const timer = window.setInterval(async () => {
      const response = await fetch("/api/dashboard", { cache: "no-store" }).catch(() => null);
      if (mounted && response?.ok) setData(await response.json());
    }, 5000);
    return () => {
      mounted = false;
      window.clearInterval(timer);
    };
  }, []);

  function notify(message: string) {
    setToast(message);
    setTimeout(() => setToast(""), 2800);
  }
  async function refresh() {
    setBusy(true);
    const response = await fetch("/api/dashboard");
    if (response.ok) setData(await response.json());
    else notify("รีเฟรชข้อมูลไม่สำเร็จ");
    setBusy(false);
  }
  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const activeNav = nav.find((item) => item.id === section) || nav[0];
  return (
    <div className="dashboard-shell">
      <aside className={`sidebar ${sidebar ? "open" : ""}`}>
        <div className="brand">
          <span className="brand-mark">
            <Wifi size={21} />
          </span>
          <span>N&T WiFi</span>
        </div>
        <div className="nav-label">Workspace</div>
        <nav className="nav">
          {nav.slice(0, 6).map(({ id, label, icon: Icon }) => (
            <Link
              key={id}
              href={`/dashboard/${id === "overview" ? "" : id}`}
              onClick={() => setSidebar(false)}
              className={`nav-link ${activeNav.id === id ? "active" : ""}`}
            >
              <Icon size={18} />
              {label}
              {id === "sessions" && (
                <span className="nav-count">{data.active.length}</span>
              )}
            </Link>
          ))}
        </nav>
        <div className="nav-label">System</div>
        <nav className="nav">
          {nav.slice(6).map(({ id, label, icon: Icon }) => (
            <Link
              key={id}
              href={`/dashboard/${id}`}
              onClick={() => setSidebar(false)}
              className={`nav-link ${activeNav.id === id ? "active" : ""}`}
            >
              <Icon size={18} />
              {label}
            </Link>
          ))}
          <button
            className="nav-link"
            style={{
              width: "100%",
              border: 0,
              cursor: "pointer",
              background: "transparent",
            }}
            onClick={logout}
          >
            <LogOut size={18} />
            ออกจากระบบ
          </button>
        </nav>
        <div className="sidebar-bottom">
          <div className="router-mini">
            <div className="router-mini-head">
              <span className="status-dot" />
              {data.router.identity}
            </div>
            <p>
              {data.router.model} · v{data.router.version}
            </p>
          </div>
        </div>
      </aside>
      <main className="dashboard-main">
        <header className="topbar">
          <button
            className="mobile-menu icon-btn"
            onClick={() => setSidebar(!sidebar)}
          >
            {sidebar ? <X size={20} /> : <Menu size={20} />}
          </button>
          <div className="search-box">
            <Search size={17} />
            <input placeholder="ค้นหาผู้ใช้, MAC address, voucher..." />
          </div>
          <div className="topbar-actions">
            <button className="icon-btn" onClick={refresh} aria-label="Refresh">
              <RefreshCw size={17} className={busy ? "spin" : ""} />
            </button>
            <button className="icon-btn" aria-label="Notifications" onClick={() => router.push("/dashboard/logs")}>
              <Bell size={17} />
            </button>
            <div className="user-pill">
              <div className="avatar">{admin.name.slice(0, 1)}</div>
              <div className="user-meta">
                <strong>{admin.name}</strong>
                <span>{admin.role}</span>
              </div>
            </div>
          </div>
        </header>
        <div className="content">
          {(data.demo || connectionError) && (
            <div className="demo-banner">
              <AlertTriangle size={16} />
              <span>
                <strong>
                  {connectionError ? "เชื่อม Router ไม่สำเร็จ:" : "Demo mode"}
                </strong>
                {connectionError ||
                  "กำลังแสดงข้อมูลตัวอย่าง—ใส่ RouterOS credentials แล้วตั้ง DEMO_MODE=false เพื่อใช้ข้อมูลจริง"}
              </span>
            </div>
          )}
          {activeNav.id === "overview" && (
            <Overview
              data={data}
              onAdd={() => setModal("user")}
              onRefresh={refresh}
            />
          )}
          {activeNav.id === "users" && (
            <Users
              data={data}
              setData={setData}
              onAdd={() => setModal("user")}
              notify={notify}
              edit={(user) => { setSelectedUser(user); setModal("edit-user"); }}
            />
          )}
          {activeNav.id === "sessions" && (
            <Sessions data={data} setData={setData} notify={notify} onRefresh={refresh} />
          )}
          {activeNav.id === "packages" && <Packages data={data} setData={setData} notify={notify} edit={(item) => { setSelectedPackage(item); setModal("package"); }} add={() => { setSelectedPackage(null); setModal("package"); }} />}
          {activeNav.id === "vouchers" && (
            <Vouchers data={data} setData={setData} notify={notify} onCreate={() => setModal("voucher")} />
          )}
          {activeNav.id === "routers" && <Routers data={data} />}
          {activeNav.id === "logs" && <Logs data={data} />}
          {activeNav.id === "settings" && (
            <SettingsPage data={data} notify={notify} />
          )}
        </div>
      </main>
      {modal === "user" && (
        <AddUserModal
          profiles={data.profiles}
          demo={data.demo}
          close={() => setModal(null)}
          added={(user) => {
            setData({ ...data, users: [user, ...data.users] });
            setModal(null);
            notify("เพิ่มผู้ใช้งานแล้ว");
          }}
        />
      )}
      {modal === "edit-user" && selectedUser && (
        <EditUserModal user={selectedUser} profiles={data.profiles} close={() => setModal(null)} done={async () => { setModal(null); await refresh(); notify("แก้ไขผู้ใช้งานแล้ว"); }} />
      )}
      {modal === "voucher" && (
        <VoucherModal
          profiles={data.profiles}
          close={() => setModal(null)}
          done={async (count) => {
            setModal(null);
            await refresh();
            notify(`สร้าง ${count} vouchers เรียบร้อย`);
          }}
        />
      )}
      {modal === "package" && (
        <PackageModal
          item={selectedPackage}
          close={() => setModal(null)}
          done={async () => {
            setModal(null);
            await refresh();
            notify(selectedPackage ? "แก้ไขแพ็กเกจแล้ว" : "สร้างแพ็กเกจแล้ว");
          }}
        />
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

function PageHead({
  eyebrow,
  title,
  subtitle,
  children,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="page-head">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {children && <div className="head-actions">{children}</div>}
    </div>
  );
}

function Overview({
  data,
  onAdd,
  onRefresh,
}: {
  data: DashboardData;
  onAdd: () => void;
  onRefresh: () => void;
}) {
  const totalTraffic = data.active.reduce(
    (sum, x) => sum + x.bytesIn + x.bytesOut,
    0,
  );
  const memory = data.router.memoryTotal
    ? Math.round((data.router.memoryUsed / data.router.memoryTotal) * 100)
    : 0;
  return (
    <>
      <PageHead
        eyebrow="Network command center"
        title="สวัสดี, ภาพรวมวันนี้"
        subtitle={`สถานะเครือข่าย ${data.router.identity} อัปเดตล่าสุดเมื่อสักครู่`}
      >
        <button className="secondary-btn" onClick={onRefresh}>
          <RefreshCw size={15} />
          รีเฟรช
        </button>
        <button className="primary-btn" onClick={onAdd}>
          <UserRoundPlus size={16} />
          เพิ่มผู้ใช้
        </button>
      </PageHead>
      <div className="stats-grid">
        <Stat
          featured
          icon={<Signal size={18} />}
          label="ผู้ใช้ออนไลน์"
          value={String(data.active.length)}
          foot="จากผู้ใช้ทั้งหมด"
          suffix={`${data.users.length} คน`}
        />
        <Stat
          icon={<UsersRound size={18} />}
          label="บัญชี HotSpot"
          value={String(data.users.length)}
          foot="พร้อมใช้งาน"
          suffix={`${data.users.filter((x) => !x.disabled).length} บัญชี`}
        />
        <Stat
          icon={<Download size={18} />}
          label="รับส่งข้อมูลวันนี้"
          value={formatBytes(totalTraffic)}
          foot="ดาวน์โหลด + อัปโหลด"
          suffix="Live"
        />
        <Stat
          icon={<CircleGauge size={18} />}
          label="Router CPU"
          value={`${data.router.cpuLoad}%`}
          foot={`Uptime ${data.router.uptime}`}
          suffix="ปกติ"
        />
      </div>
      <div className="dashboard-grid">
        <div className="card card-pad">
          <div className="card-head">
            <div>
              <h3>การใช้งานเครือข่าย</h3>
              <p>อัตรารับส่งข้อมูลจริงจาก WAN (Mbps)</p>
            </div>
            <div className="legend">
              <span>
                <i />
                Download
              </span>
              <span>
                <i />
                Upload
              </span>
            </div>
          </div>
          <div style={{ width: "100%", height: 280 }}>
            <ResponsiveContainer>
              <AreaChart data={data.traffic}>
                <defs>
                  <linearGradient id="down" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#18a676" stopOpacity={0.26} />
                    <stop offset="95%" stopColor="#18a676" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="#eef2ef" />
                <XAxis
                  dataKey="time"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: "#87938f" }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: "#87938f" }}
                />
                <Tooltip
                  contentStyle={{
                    border: 0,
                    borderRadius: 12,
                    boxShadow: "0 10px 35px rgba(0,0,0,.1)",
                    fontSize: 11,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="download"
                  stroke="#18a676"
                  strokeWidth={2.5}
                  fill="url(#down)"
                />
                <Area
                  type="monotone"
                  dataKey="upload"
                  stroke="#a6cf53"
                  strokeWidth={2}
                  fill="transparent"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card card-pad">
          <div className="card-head">
            <div>
              <h3>สุขภาพ Router</h3>
              <p>
                {data.router.model} · RouterOS {data.router.version}
              </p>
            </div>
            <span className="badge">Online</span>
          </div>
          <div className="health-ring">
            <div>
              <strong>
                {Math.max(
                  0,
                  100 - Math.round((data.router.cpuLoad + memory) / 2),
                )}
                %
              </strong>
              <span>Health score</span>
            </div>
          </div>
          <div className="health-list">
            <Health label="CPU" value={data.router.cpuLoad} />
            <Health label="Memory" value={memory} />
            <Health label="Storage" value={37} />
          </div>
        </div>
      </div>
      <RecentSessions data={data} />
    </>
  );
}

function Stat({
  icon,
  label,
  value,
  foot,
  suffix,
  featured,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  foot: string;
  suffix: string;
  featured?: boolean;
}) {
  return (
    <div className={`stat-card ${featured ? "featured" : ""}`}>
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        <span className="stat-icon">{icon}</span>
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-foot">
        <span className="up">{suffix}</span>
        <span>{foot}</span>
      </div>
    </div>
  );
}
function Health({ label, value }: { label: string; value: number }) {
  return (
    <div className="health-row">
      <span>{label}</span>
      <div className="bar">
        <i style={{ width: `${Math.min(value, 100)}%` }} />
      </div>
      <strong>{value}%</strong>
    </div>
  );
}

function RecentSessions({ data }: { data: DashboardData }) {
  return (
    <div className="card table-card">
      <div className="card-pad card-head">
        <div>
          <h3>ผู้ใช้งานล่าสุด</h3>
          <p>Session ที่กำลังเชื่อมต่อ HotSpot</p>
        </div>
        <Link href="/dashboard/sessions" className="secondary-btn">
          ดูทั้งหมด
          <ChevronRight size={14} />
        </Link>
      </div>
      <SessionTable rows={data.active.slice(0, 5)} />
    </div>
  );
}

function SessionTable({
  rows,
  disconnect,
}: {
  rows: DashboardData["active"];
  disconnect?: (id: string) => void;
}) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>ผู้ใช้</th>
            <th>IP / MAC</th>
            <th>ระยะเวลา</th>
            <th>รับส่งข้อมูล</th>
            <th>สถานะ</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((x) => (
            <tr key={x.id}>
              <td>
                <div className="user-cell">
                  <span className="user-dot">
                    <Smartphone size={15} />
                  </span>
                  <span>
                    <strong>{x.user}</strong>
                    <small>{x.server}</small>
                  </span>
                </div>
              </td>
              <td>
                <strong>{x.address}</strong>
                <br />
                <small style={{ color: "#8a9793" }}>{x.macAddress}</small>
              </td>
              <td>{x.uptime}</td>
              <td>
                <Download size={11} /> {formatBytes(x.bytesOut)} &nbsp;{" "}
                <Upload size={11} /> {formatBytes(x.bytesIn)}
              </td>
              <td>
                <span className="badge">Online</span>
              </td>
              <td>
                <div className="row-actions">
                  {disconnect && (
                    <button
                      title="ตัดการเชื่อมต่อ"
                      className="tiny-btn danger"
                      onClick={() => disconnect(x.id)}
                    >
                      <Power size={14} />
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <Empty title="ยังไม่มีผู้ใช้ออนไลน์" />}
    </div>
  );
}

function Users({
  data,
  setData,
  onAdd,
  notify,
  edit,
}: {
  data: DashboardData;
  setData: (d: DashboardData) => void;
  onAdd: () => void;
  notify: (m: string) => void;
  edit: (user: HotspotUser) => void;
}) {
  const [query, setQuery] = useState("");
  const rows = useMemo(
    () =>
      data.users.filter((x) =>
        `${x.name} ${x.profile} ${x.comment}`
          .toLowerCase()
          .includes(query.toLowerCase()),
      ),
    [data.users, query],
  );
  async function remove(user: HotspotUser) {
    if (!confirm(`ลบบัญชี ${user.name} หรือไม่?`)) return;
    const response = await fetch(
      `/api/hotspot/users/${encodeURIComponent(user.id)}`,
      { method: "DELETE" },
    );
    if (response.ok) {
      setData({ ...data, users: data.users.filter((x) => x.id !== user.id) });
      notify("ลบบัญชีแล้ว");
    } else notify("ลบบัญชีไม่สำเร็จ");
  }
  async function toggle(user: HotspotUser) {
    const response = await fetch(`/api/hotspot/users/${encodeURIComponent(user.id)}`, {
      method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ disabled: !user.disabled }),
    });
    if (response.ok) {
      setData({ ...data, users: data.users.map((item) => item.id === user.id ? { ...item, disabled: !item.disabled } : item) });
      notify(user.disabled ? "เปิดใช้งานบัญชีแล้ว" : "ระงับบัญชีแล้ว");
    } else notify("แก้ไขบัญชีไม่สำเร็จ");
  }
  return (
    <>
      <PageHead
        eyebrow="HotSpot accounts"
        title="ผู้ใช้งาน WiFi"
        subtitle="สร้าง แก้ไข ระงับ และกำหนดแพ็กเกจให้ผู้ใช้งาน"
      >
        <button className="secondary-btn" onClick={() => downloadCsv("hotspot-users.csv", [["username", "profile", "uptime", "limit", "status"], ...rows.map((x) => [x.name, x.profile, x.uptime, x.limitUptime || "", x.disabled ? "disabled" : "active"])])}>
          <Download size={15} />
          ส่งออก CSV
        </button>
        <button className="primary-btn" onClick={onAdd}>
          <Plus size={16} />
          เพิ่มผู้ใช้
        </button>
      </PageHead>
      <div className="card">
        <div className="card-pad card-head">
          <div>
            <h3>บัญชีทั้งหมด</h3>
            <p>
              {rows.length} จาก {data.users.length} บัญชี
            </p>
          </div>
          <div className="search-box" style={{ display: "block", width: 280 }}>
            <Search size={16} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ค้นหาชื่อหรือแพ็กเกจ"
            />
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>ชื่อผู้ใช้</th>
                <th>แพ็กเกจ</th>
                <th>ใช้ไป</th>
                <th>ปริมาณข้อมูล</th>
                <th>สถานะ</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((x) => (
                <tr key={x.id}>
                  <td>
                    <div className="user-cell">
                      <span className="user-dot">
                        {x.name.slice(0, 2).toUpperCase()}
                      </span>
                      <span>
                        <strong>{x.name}</strong>
                        <small>{x.comment || "HotSpot user"}</small>
                      </span>
                    </div>
                  </td>
                  <td>
                    <span className="badge gray">{x.profile}</span>
                  </td>
                  <td>
                    {x.uptime}
                    <br />
                    <small style={{ color: "#8a9793" }}>
                      Limit {x.limitUptime || "ไม่จำกัด"}
                    </small>
                  </td>
                  <td>{formatBytes(x.bytesIn + x.bytesOut)}</td>
                  <td>
                    <span className={`badge ${x.disabled ? "orange" : ""}`}>
                      {x.disabled ? "ระงับ" : "ใช้งานได้"}
                    </span>
                  </td>
                  <td>
                    <div className="row-actions">
                      <button className="tiny-btn" title="แก้ไขผู้ใช้" onClick={() => edit(x)}><MoreHorizontal size={15} /></button>
                      <button className="tiny-btn" title={x.disabled ? "เปิดใช้งาน" : "ระงับบัญชี"} onClick={() => toggle(x)}>
                        <Power size={14} />
                      </button>
                      <button
                        className="tiny-btn danger"
                        onClick={() => remove(x)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="card table-card">
        <div className="card-pad card-head"><div><h3>สมาชิกที่สมัครผ่านหน้า WiFi</h3><p>{data.members.length} คน · ข้อมูลจริงจาก MySQL</p></div></div>
        <div className="table-wrap"><table className="data-table"><thead><tr><th>ชื่อสมาชิก</th><th>เบอร์โทร</th><th>MAC Address</th><th>บัญชี HotSpot</th><th>สมัครเมื่อ</th></tr></thead>
          <tbody>{data.members.map((member) => <tr key={member.id}><td><strong>{member.fullName}</strong></td><td>{member.phone}</td><td>{member.macAddress}</td><td><span className="badge gray">{member.username}</span></td><td>{new Date(member.createdAt).toLocaleString("th-TH")}</td></tr>)}</tbody>
        </table>{!data.members.length && <Empty title="ยังไม่มีสมาชิกสมัครผ่านหน้า WiFi" />}</div>
      </div>
    </>
  );
}

function Sessions({
  data,
  setData,
  notify,
  onRefresh,
}: {
  data: DashboardData;
  setData: (d: DashboardData) => void;
  notify: (m: string) => void;
  onRefresh: () => void;
}) {
  async function disconnect(id: string) {
    const response = await fetch(
      `/api/hotspot/active/${encodeURIComponent(id)}`,
      { method: "DELETE" },
    );
    if (response.ok) {
      setData({ ...data, active: data.active.filter((x) => x.id !== id) });
      notify("ตัดการเชื่อมต่อแล้ว");
    } else notify("ดำเนินการไม่สำเร็จ");
  }
  return (
    <>
      <PageHead
        eyebrow="Live connections"
        title="ออนไลน์ตอนนี้"
        subtitle="ติดตาม session และตัดการเชื่อมต่อได้แบบเรียลไทม์"
      >
        <button className="secondary-btn" onClick={onRefresh}>
          <RefreshCw size={15} />
          รีเฟรช
        </button>
      </PageHead>
      <div className="stats-grid">
        <Stat
          featured
          icon={<Activity size={18} />}
          label="Active sessions"
          value={String(data.active.length)}
          foot="กำลังเชื่อมต่อ"
          suffix="Live"
        />
        <Stat
          icon={<Download size={18} />}
          label="Download"
          value={formatBytes(data.active.reduce((s, x) => s + x.bytesOut, 0))}
          foot="รวม session"
          suffix="Total"
        />
        <Stat
          icon={<Upload size={18} />}
          label="Upload"
          value={formatBytes(data.active.reduce((s, x) => s + x.bytesIn, 0))}
          foot="รวม session"
          suffix="Total"
        />
        <Stat
          icon={<Clock3 size={18} />}
          label="เฉลี่ยต่อ Session"
          value={data.active[0]?.uptime || "-"}
          foot="ระยะเวลาใช้งาน"
          suffix="Avg"
        />
      </div>
      <div className="card table-card">
        <SessionTable rows={data.active} disconnect={disconnect} />
      </div>
    </>
  );
}

function Packages({ data, setData, notify, edit, add }: { data: DashboardData; setData: (d: DashboardData) => void; notify: (m: string) => void; edit: (item: HotspotProfile) => void; add: () => void }) {
  const icons = [Zap, Clock3, ShieldCheck, Gauge];
  async function remove(item: HotspotProfile) {
    if (item.isDefault || item.name === data.settings.freeProfile) return notify("ไม่สามารถลบแพ็กเกจ default หรือแพ็กเกจฟรีได้");
    if (!confirm(`ลบแพ็กเกจ ${item.name} หรือไม่?`)) return;
    const response = await fetch(`/api/packages/${encodeURIComponent(item.id)}`, { method: "DELETE" });
    if (response.ok) {
      setData({ ...data, packages: data.packages.filter((x) => x.id !== item.id), profiles: data.profiles.filter((x) => x !== item.name) });
      notify("ลบแพ็กเกจแล้ว");
    } else notify("ลบแพ็กเกจไม่สำเร็จ อาจยังมีผู้ใช้แพ็กเกจนี้อยู่");
  }
  return (
    <>
      <PageHead eyebrow="Speed & limits" title="แพ็กเกจ HotSpot" subtitle="จัดการความเร็ว ระยะเวลา และข้อจำกัดการใช้งาน">
        <button className="primary-btn" onClick={add}><Plus size={16} />สร้างแพ็กเกจ</button>
      </PageHead>
      <div className="section-grid">
        {data.packages.map((item, i) => {
          const Icon = icons[i % icons.length];
          return (
            <div className="card package-card" key={item.id}>
              <span className="package-icon"><Icon size={20} /></span>
              <h3>{item.name}{item.name === data.settings.freeProfile ? " · Free" : ""}</h3>
              <p>ความเร็ว {item.rateLimit || "ไม่จำกัด"} · Session {item.sessionTimeout || "ไม่จำกัด"} · {item.sharedUsers} อุปกรณ์</p>
              <div className="package-meta">
                <span>ผู้ใช้งาน <strong>{data.users.filter((x) => x.profile === item.name).length}</strong></span>
                <span>Active <strong>{data.active.filter((a) => data.users.find((u) => u.name === a.user)?.profile === item.name).length}</strong></span>
              </div>
              <div className="row-actions" style={{ marginTop: 14 }}>
                <button className="secondary-btn" onClick={() => edit(item)}>แก้ไข</button>
                {!item.isDefault && item.name !== data.settings.freeProfile && <button className="tiny-btn danger" title="ลบแพ็กเกจ" onClick={() => remove(item)}><Trash2 size={14} /></button>}
              </div>
            </div>
          );
        })}
        <button className="card package-card" style={{ borderStyle: "dashed", cursor: "pointer", background: "transparent", textAlign: "left" }} onClick={add}>
          <span className="package-icon"><Plus size={20} /></span><h3>เพิ่มแพ็กเกจใหม่</h3><p>ตั้งค่า rate limit และ session timeout</p>
        </button>
      </div>
    </>
  );
}

function Vouchers({
  data,
  setData,
  notify,
  onCreate,
}: {
  data: DashboardData;
  setData: (d: DashboardData) => void;
  notify: (m: string) => void;
  onCreate: () => void;
}) {
  async function remove(id: number) {
    if (!confirm("ลบ Voucher นี้หรือไม่?")) return;
    const response = await fetch(`/api/vouchers/${id}`, { method: "DELETE" });
    if (response.ok) { setData({ ...data, vouchers: data.vouchers.filter((x) => x.id !== id) }); notify("ลบ Voucher แล้ว"); }
    else notify("ลบ Voucher ไม่สำเร็จ");
  }
  return (
    <>
      <PageHead
        eyebrow="Access codes"
        title="WiFi Vouchers"
        subtitle="สร้างรหัสเข้าใช้งานแบบชุด พร้อมพิมพ์และส่งออก"
      >
        <button className="secondary-btn" onClick={() => downloadCsv("wifi-vouchers.csv", [["code", "password", "profile", "time_limit", "status"], ...data.vouchers.map((x) => [x.code, x.password, x.profile, x.timeLimit, x.status])])}>
          <Download size={15} />
          ส่งออก
        </button>
        <button className="primary-btn" onClick={onCreate}>
          <Gift size={16} />
          สร้าง Vouchers
        </button>
      </PageHead>
      <div className="stats-grid">
        <Stat
          featured
          icon={<TicketCheck size={18} />}
          label="พร้อมใช้งาน"
          value={String(data.vouchers.filter((x) => x.status === "available").length)}
          foot="รหัสที่ยังไม่ถูกใช้"
          suffix="Available"
        />
        <Stat
          icon={<Activity size={18} />}
          label="กำลังใช้งาน"
          value={String(
            data.vouchers.filter((voucher) => data.active.some((session) => session.user === voucher.code)).length,
          )}
          foot="Activated vouchers"
          suffix="Active"
        />
        <Stat
          icon={<Clock3 size={18} />}
          label="หมดอายุ"
          value={String(data.vouchers.filter((x) => x.status === "expired").length)}
          foot="ในเดือนนี้"
          suffix="Expired"
        />
        <Stat
          icon={<Box size={18} />}
          label="สร้างทั้งหมด"
          value={String(data.vouchers.length)}
          foot="ทุกชุด"
          suffix="Total"
        />
      </div>
      <div className="card table-card">
        <div className="card-pad card-head">
          <div>
            <h3>รหัสล่าสุด</h3>
            <p>ข้อมูลจริงจาก MySQL และบัญชีบน MikroTik</p>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>รหัส</th>
                <th>แพ็กเกจ</th>
                <th>ระยะเวลา</th>
                <th>สถานะ</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {data.vouchers.map((voucher) => (
                <tr key={voucher.id}>
                  <td>
                    <div className="user-cell">
                      <span className="user-dot">
                        <KeyRound size={15} />
                      </span>
                      <span><strong style={{ letterSpacing: ".05em" }}>{voucher.code}</strong><small>{voucher.password}</small></span>
                    </div>
                  </td>
                  <td>{voucher.profile}</td>
                  <td>{voucher.timeLimit || "ไม่จำกัด"}</td>
                  <td>
                    <span className={`badge ${voucher.status !== "available" ? "orange" : ""}`}>
                      {voucher.status}
                    </span>
                  </td>
                  <td>
                    <div className="row-actions">
                      <button
                        className="tiny-btn"
                        onClick={() => navigator.clipboard.writeText(`${voucher.code} / ${voucher.password}`)}
                      >
                        <Copy size={14} />
                      </button>
                      <button className="tiny-btn danger" onClick={() => remove(voucher.id)}><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!data.vouchers.length && <Empty title="ยังไม่มี Voucher" />}
        </div>
      </div>
    </>
  );
}

function Routers({ data }: { data: DashboardData }) {
  return (
    <>
      <PageHead
        eyebrow="Infrastructure"
        title="อุปกรณ์เครือข่าย"
        subtitle="สถานะ Router และ Interface ทั้งหมด"
      >
        <button className="primary-btn" onClick={() => window.location.reload()}>
          <RefreshCw size={16} />
          ตรวจสอบใหม่
        </button>
      </PageHead>
      <div className="card card-pad" style={{ marginBottom: 18 }}>
        <div className="card-head">
          <div className="user-cell">
            <span className="user-dot" style={{ width: 48, height: 48 }}>
              <RouterIcon size={22} />
            </span>
            <span>
              <h3 style={{ margin: 0 }}>{data.router.identity}</h3>
              <small>
                {data.router.model} · RouterOS {data.router.version}
              </small>
            </span>
          </div>
          <span className="badge">Online</span>
        </div>
        <div className="section-grid">
          <div className="package-meta">
            <span>IP Address</span>
            <strong>
              {process.env.NEXT_PUBLIC_ROUTER_HOST || "192.168.200.1"}
            </strong>
          </div>
          <div className="package-meta">
            <span>CPU load</span>
            <strong>{data.router.cpuLoad}%</strong>
          </div>
          <div className="package-meta">
            <span>Uptime</span>
            <strong>{data.router.uptime}</strong>
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-pad card-head">
          <div>
            <h3>Interfaces</h3>
            <p>พอร์ตและ interface ที่ตรวจพบ</p>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Interface</th>
                <th>ประเภท</th>
                <th>RX</th>
                <th>TX</th>
                <th>สถานะ</th>
              </tr>
            </thead>
            <tbody>
              {data.interfaces.map((x) => (
                <tr key={x.id}>
                  <td>
                    <div className="user-cell">
                      <span className="user-dot">
                        <Cable size={15} />
                      </span>
                      <strong>{x.name}</strong>
                    </div>
                  </td>
                  <td>{x.type}</td>
                  <td>{formatBytes(x.rxByte)}</td>
                  <td>{formatBytes(x.txByte)}</td>
                  <td>
                    <span
                      className={`badge ${x.running && !x.disabled ? "" : "orange"}`}
                    >
                      {x.running && !x.disabled ? "Running" : "Inactive"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function Logs({ data }: { data: DashboardData }) {
  return (
    <>
      <PageHead
        eyebrow="Audit & events"
        title="บันทึกระบบ"
        subtitle="ตรวจสอบกิจกรรมผู้ดูแลและเหตุการณ์จาก RouterOS"
      >
        <button className="secondary-btn" onClick={() => downloadCsv("audit-logs.csv", [["action", "resource", "detail", "admin", "created_at"], ...data.logs.map((x) => [x.action, x.resource, JSON.stringify(x.detail || {}), x.adminName, x.createdAt])])}>
          <Download size={15} />
          ส่งออก Logs
        </button>
      </PageHead>
      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>เหตุการณ์</th>
                <th>รายละเอียด</th>
                <th>ผู้ดำเนินการ</th>
                <th>เวลา</th>
              </tr>
            </thead>
            <tbody>
              {data.logs.map((log) => (
                <tr key={log.id}>
                  <td>
                    <div className="user-cell">
                      <span className="user-dot">
                        <FileClock size={15} />
                      </span>
                      <strong>{log.action}</strong>
                    </div>
                  </td>
                  <td>{log.resource} · {JSON.stringify(log.detail || {})}</td>
                  <td>
                    <span className="badge gray">{log.adminName}</span>
                  </td>
                  <td>{new Date(log.createdAt).toLocaleString("th-TH")}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!data.logs.length && <Empty title="ยังไม่มีบันทึกระบบ" />}
        </div>
      </div>
    </>
  );
}

function SettingsPage({
  data,
  notify,
}: {
  data: DashboardData;
  notify: (m: string) => void;
}) {
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState("");
  const [settings, setSettings] = useState(data.settings);
  async function test() {
    setTesting(true);
    setResult("");
    const r = await fetch("/api/router/test", { method: "POST" });
    const j = await r.json();
    setResult(
      r.ok ? `เชื่อมต่อสำเร็จ: ${j.identity} · RouterOS ${j.version}` : j.error,
    );
    setTesting(false);
  }
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setSaving(true); setResult("");
    const response = await fetch("/api/settings/wifi", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(settings) });
    const body = await response.json(); setSaving(false);
    if (response.ok) { setResult("บันทึกแล้ว และซิงก์แพ็กเกจฟรีไปยัง MikroTik เรียบร้อย"); notify("บันทึกการตั้งค่า WiFi แล้ว"); }
    else setResult(body.error || "บันทึกไม่สำเร็จ");
  }
  return (
    <>
      <PageHead
        eyebrow="Configuration"
        title="ตั้งค่าระบบ"
        subtitle="การเชื่อมต่อ RouterOS ความปลอดภัย และข้อมูลแบรนด์"
      />
      <div className="settings-stack">
        <form className="card settings-form" onSubmit={save}>
          <h3>แพ็กเกจสมาชิกฟรี</h3>
          <p>ค่าที่บันทึกจะถูกใช้กับผู้สมัครใหม่และซิงก์บัญชี Self-register เดิมบน MikroTik</p>
          <div className="form-grid">
            <div className="field wide"><label>ชื่อ WiFi / แบรนด์</label><input value={settings.brandName} onChange={(e) => setSettings({ ...settings, brandName: e.target.value })} required /></div>
            <div className="field"><label>ชื่อ Profile บน MikroTik</label><input value={settings.freeProfile} onChange={(e) => setSettings({ ...settings, freeProfile: e.target.value })} required /></div>
            <div className="field"><label>เวลารวมต่อสมาชิก</label><input value={settings.freeLimitUptime} onChange={(e) => setSettings({ ...settings, freeLimitUptime: e.target.value })} placeholder="เช่น 2h, 1d" required /></div>
            <div className="field"><label>ความเร็ว Upload/Download</label><input value={settings.freeRateLimit} onChange={(e) => setSettings({ ...settings, freeRateLimit: e.target.value })} placeholder="เช่น 5M/5M" /></div>
            <div className="field"><label>เวลาสูงสุดต่อ Session</label><input value={settings.freeSessionTimeout} onChange={(e) => setSettings({ ...settings, freeSessionTimeout: e.target.value })} placeholder="เช่น 1h" /></div>
            <div className="field"><label>จำนวนอุปกรณ์พร้อมกัน</label><input type="number" min="1" max="100" value={settings.freeSharedUsers} onChange={(e) => setSettings({ ...settings, freeSharedUsers: Number(e.target.value) })} /></div>
            <div className="field"><label>Data limit (Bytes, 0 = ไม่จำกัด)</label><input type="number" min="0" value={settings.freeDataLimit || 0} onChange={(e) => setSettings({ ...settings, freeDataLimit: Number(e.target.value) || null })} /></div>
            <div className="field wide"><label>ข้อความติดต่อ</label><input value={settings.supportText} onChange={(e) => setSettings({ ...settings, supportText: e.target.value })} /></div>
            <label className="toggle-row wide"><input type="checkbox" checked={settings.registrationEnabled} onChange={(e) => setSettings({ ...settings, registrationEnabled: e.target.checked })} /> เปิดรับสมัครสมาชิกฟรี</label>
          </div>
          <div className="modal-actions"><button className="primary-btn" disabled={saving}><ShieldCheck size={15} />{saving ? "กำลังซิงก์..." : "บันทึกและซิงก์ MikroTik"}</button></div>
        </form>
        <div className="card settings-form">
          <h3>การเชื่อมต่อ MikroTik</h3>
          <p>
            Dashboard เชื่อมต่อ API จากฝั่ง Server เท่านั้น
            ค่าจริงอ่านจากไฟล์ .env เพื่อไม่ส่งรหัสผ่านไปยัง Browser
          </p>
          <div className="form-grid">
            <div className="field wide">
              <label>Router name</label>
              <input defaultValue={data.router.identity} readOnly />
            </div>
            <div className="field wide">
              <label>Host / IP address</label>
              <input defaultValue="กำหนดจาก MIKROTIK_HOST ใน .env" readOnly />
            </div>
            <div className="field">
              <label>API port</label>
              <input defaultValue="8728" readOnly />
            </div>
            <div className="field">
              <label>Protocol</label>
              <select defaultValue="plain" disabled>
                <option value="plain">API (LAN/VPN)</option>
                <option value="tls">API-SSL</option>
              </select>
            </div>
            <div className="field">
              <label>Username</label>
              <input defaultValue="dashboard" readOnly />
            </div>
            <div className="field">
              <label>Password</label>
              <input type="password" defaultValue="••••••••••" readOnly />
            </div>
          </div>
          {result && <div className="connection-result">{result}</div>}
          <div className="modal-actions">
            <button className="secondary-btn" onClick={test} disabled={testing}>
              <RadioTower size={15} />
              {testing ? "กำลังทดสอบ..." : "ทดสอบการเชื่อมต่อ"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

function Empty({ title }: { title: string }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">
        <Wifi size={20} />
      </div>
      {title}
    </div>
  );
}

function AddUserModal({
  profiles,
  demo,
  close,
  added,
}: {
  profiles: string[];
  demo: boolean;
  close: () => void;
  added: (u: HotspotUser) => void;
}) {
  const [loading, setLoading] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const form = new FormData(e.currentTarget);
    const payload = Object.fromEntries(form);
    const response = await fetch("/api/hotspot/users", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const result = await response.json();
    setLoading(false);
    if (response.ok)
      added({
        id: result.id || `demo-${Date.now()}`,
        name: String(payload.name),
        profile: String(payload.profile),
        uptime: "0s",
        bytesIn: 0,
        bytesOut: 0,
        limitUptime: String(payload.limitUptime || ""),
        comment: String(payload.comment || ""),
        disabled: false,
      });
  }
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => e.target === e.currentTarget && close()}
    >
      <form className="modal" onSubmit={submit}>
        <div className="modal-head">
          <div>
            <span className="eyebrow">New hotspot account</span>
            <h2>เพิ่มผู้ใช้งาน WiFi</h2>
          </div>
          <button type="button" className="modal-close" onClick={close}>
            <X size={17} />
          </button>
        </div>
        {demo && (
          <div className="demo-banner" style={{ margin: "0 0 18px" }}>
            <AlertTriangle size={15} />
            ข้อมูลจะจำลองในหน้าจอนี้
          </div>
        )}
        <div className="form-grid">
          <div className="field">
            <label>Username</label>
            <input name="name" placeholder="guest-0001" required />
          </div>
          <div className="field">
            <label>Password</label>
            <input name="password" placeholder="รหัสผ่าน" required />
          </div>
          <div className="field">
            <label>แพ็กเกจ</label>
            <select name="profile">
              {profiles.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>จำกัดเวลา</label>
            <input name="limitUptime" placeholder="เช่น 2h, 1d" />
          </div>
          <div className="field wide">
            <label>หมายเหตุ</label>
            <input name="comment" placeholder="ห้อง / ลูกค้า / รายละเอียด" />
          </div>
        </div>
        <div className="modal-actions">
          <button type="button" className="secondary-btn" onClick={close}>
            ยกเลิก
          </button>
          <button className="primary-btn" disabled={loading}>
            <UserRoundPlus size={16} />
            {loading ? "กำลังเพิ่ม..." : "เพิ่มผู้ใช้"}
          </button>
        </div>
      </form>
    </div>
  );
}

function EditUserModal({ user, profiles, close, done }: { user: HotspotUser; profiles: string[]; close: () => void; done: () => void }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setLoading(true); setError("");
    const form = new FormData(e.currentTarget);
    const password = String(form.get("password") || "");
    const payload: { profile: string; password?: string } = { profile: String(form.get("profile")) };
    if (password) payload.password = password;
    const response = await fetch(`/api/hotspot/users/${encodeURIComponent(user.id)}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
    const body = await response.json(); setLoading(false);
    if (response.ok) done(); else setError(body.error || "แก้ไขผู้ใช้ไม่สำเร็จ");
  }
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <form className="modal" onSubmit={submit}>
        <div className="modal-head"><div><span className="eyebrow">HotSpot account</span><h2>แก้ไข {user.name}</h2></div><button type="button" className="modal-close" onClick={close}><X size={17} /></button></div>
        {error && <div className="form-error">{error}</div>}
        <div className="form-grid">
          <div className="field wide"><label>แพ็กเกจ</label><select name="profile" defaultValue={user.profile}>{profiles.map((x) => <option key={x}>{x}</option>)}</select></div>
          <div className="field wide"><label>รหัสผ่านใหม่ (เว้นว่างเพื่อใช้รหัสเดิม)</label><input name="password" type="password" autoComplete="new-password" /></div>
        </div>
        <div className="modal-actions"><button type="button" className="secondary-btn" onClick={close}>ยกเลิก</button><button className="primary-btn" disabled={loading}>{loading ? "กำลังบันทึก..." : "บันทึก"}</button></div>
      </form>
    </div>
  );
}

function VoucherModal({
  profiles,
  close,
  done,
}: {
  profiles: string[];
  close: () => void;
  done: (n: number) => void;
}) {
  const [loading, setLoading] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const payload = Object.fromEntries(new FormData(e.currentTarget));
    const r = await fetch("/api/vouchers", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    setLoading(false);
    if (r.ok) done(Number(payload.count));
  }
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => e.target === e.currentTarget && close()}
    >
      <form className="modal" onSubmit={submit}>
        <div className="modal-head">
          <div>
            <span className="eyebrow">Batch generator</span>
            <h2>สร้าง WiFi Vouchers</h2>
          </div>
          <button type="button" className="modal-close" onClick={close}>
            <X size={17} />
          </button>
        </div>
        <div className="form-grid">
          <div className="field">
            <label>จำนวน</label>
            <input
              name="count"
              type="number"
              min="1"
              max="100"
              defaultValue="10"
              required
            />
          </div>
          <div className="field">
            <label>Prefix</label>
            <input name="prefix" defaultValue="NT" />
          </div>
          <div className="field">
            <label>แพ็กเกจ</label>
            <select name="profile">
              {profiles.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>จำกัดเวลา</label>
            <input name="limitUptime" defaultValue="2h" />
          </div>
        </div>
        <div className="modal-actions">
          <button type="button" className="secondary-btn" onClick={close}>
            ยกเลิก
          </button>
          <button className="primary-btn" disabled={loading}>
            <Gift size={16} />
            {loading ? "กำลังสร้าง..." : "สร้างรหัส"}
          </button>
        </div>
      </form>
    </div>
  );
}

function PackageModal({ item, close, done }: { item: HotspotProfile | null; close: () => void; done: () => void }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setLoading(true); setError("");
    const payload = Object.fromEntries(new FormData(e.currentTarget));
    const url = item ? `/api/packages/${encodeURIComponent(item.id)}` : "/api/packages";
    const response = await fetch(url, { method: item ? "PATCH" : "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
    const body = await response.json(); setLoading(false);
    if (response.ok) done(); else setError(body.error || "บันทึกแพ็กเกจไม่สำเร็จ");
  }
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <form className="modal" onSubmit={submit}>
        <div className="modal-head"><div><span className="eyebrow">RouterOS user profile</span><h2>{item ? "แก้ไขแพ็กเกจ" : "สร้างแพ็กเกจ"}</h2></div><button type="button" className="modal-close" onClick={close}><X size={17} /></button></div>
        {error && <div className="form-error">{error}</div>}
        <div className="form-grid">
          <div className="field wide"><label>ชื่อแพ็กเกจ</label><input name="name" defaultValue={item?.name || ""} readOnly={item?.isDefault} placeholder="guest-5mbps" required /></div>
          <div className="field"><label>Rate limit (Upload/Download)</label><input name="rateLimit" defaultValue={item?.rateLimit || ""} placeholder="5M/5M" /></div>
          <div className="field"><label>Session timeout</label><input name="sessionTimeout" defaultValue={item?.sessionTimeout || ""} placeholder="1h" /></div>
          <div className="field"><label>Idle timeout</label><input name="idleTimeout" defaultValue={item?.idleTimeout || "none"} placeholder="none" /></div>
          <div className="field"><label>Shared users</label><input name="sharedUsers" type="number" min="1" max="100" defaultValue={item?.sharedUsers || 1} /></div>
        </div>
        <div className="modal-actions"><button type="button" className="secondary-btn" onClick={close}>ยกเลิก</button><button className="primary-btn" disabled={loading}>{loading ? "กำลังบันทึก..." : "บันทึกแพ็กเกจ"}</button></div>
      </form>
    </div>
  );
}
