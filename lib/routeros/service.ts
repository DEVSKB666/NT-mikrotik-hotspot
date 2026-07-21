import { demoDashboard } from "../demo";
import { getDb } from "../db";
import { getWifiSettings } from "../settings";
import type { ActiveSession, AuditItem, DashboardData, HotspotUser, InterfaceItem, MemberItem, VoucherItem } from "../types";
import { withRouter } from "./client";

const num = (value?: string) => Number(value || 0);
const yes = (value?: string) => value === "true";

type TrafficPoint = DashboardData["traffic"][number];
type TrafficCounter = { interfaceName: string; rx: number; tx: number; at: number };

let previousTrafficCounter: TrafficCounter | null = null;
let trafficHistory: TrafficPoint[] = [];

function sampleWanTraffic(rows: Record<string, string>[]): TrafficPoint[] {
  const preferredName = process.env.MIKROTIK_WAN_INTERFACE || "ether1";
  const wan = rows.find((row) => row.name === preferredName)
    || rows.find((row) => row.type === "ether" && row.running === "true" && row.disabled !== "true");
  if (!wan) return trafficHistory;

  const current: TrafficCounter = {
    interfaceName: wan.name,
    rx: num(wan["rx-byte"]),
    tx: num(wan["tx-byte"]),
    at: Date.now(),
  };
  const previous = previousTrafficCounter;
  previousTrafficCounter = current;

  if (!previous || previous.interfaceName !== current.interfaceName) {
    trafficHistory = [{ time: new Date(current.at).toLocaleTimeString("th-TH", { hour12: false }), download: 0, upload: 0 }];
    return trafficHistory;
  }

  const elapsedSeconds = (current.at - previous.at) / 1000;
  if (elapsedSeconds < 1 || current.rx < previous.rx || current.tx < previous.tx) return trafficHistory;

  trafficHistory = [
    ...trafficHistory,
    {
      time: new Date(current.at).toLocaleTimeString("th-TH", { hour12: false }),
      download: Number((((current.rx - previous.rx) * 8) / elapsedSeconds / 1_000_000).toFixed(2)),
      upload: Number((((current.tx - previous.tx) * 8) / elapsedSeconds / 1_000_000).toFixed(2)),
    },
  ].slice(-24);
  return trafficHistory;
}

export async function getDashboardData(): Promise<DashboardData> {
  if (process.env.DEMO_MODE !== "false" || !process.env.MIKROTIK_USERNAME) return demoDashboard();
  return withRouter(async (router) => {
    // RouterOS API replies are sentence-based. Keep commands sequential unless
    // tags are added, so responses from RouterOS 6.x can never be interleaved.
    const resource = await router.command("/system/resource/print");
    const identity = await router.command("/system/identity/print");
    const board = await router.command("/system/routerboard/print").catch(() => []);
    const userRows = await router.command("/ip/hotspot/user/print");
    const activeRows = await router.command("/ip/hotspot/active/print");
    const profileRows = await router.command("/ip/hotspot/user/profile/print");
    const interfaceRows = await router.command("/interface/print");
    const r = resource[0] || {};
    const users: HotspotUser[] = userRows.map((x) => ({
      id: x[".id"], name: x.name, profile: x.profile || "default", uptime: x.uptime || "0s",
      bytesIn: num(x["bytes-in"]), bytesOut: num(x["bytes-out"]), limitUptime: x["limit-uptime"],
      disabled: yes(x.disabled), comment: x.comment,
    }));
    const active: ActiveSession[] = activeRows.map((x) => ({
      id: x[".id"], user: x.user, address: x.address, macAddress: x["mac-address"], uptime: x.uptime,
      bytesIn: num(x["bytes-in"]), bytesOut: num(x["bytes-out"]), server: x.server || "hotspot",
    }));
    const interfaces: InterfaceItem[] = interfaceRows.map((x) => ({
      id: x[".id"], name: x.name, type: x.type, running: yes(x.running), disabled: yes(x.disabled),
      rxByte: num(x["rx-byte"]), txByte: num(x["tx-byte"]),
    }));
    const db = getDb();
    const [settings, voucherRows, logRows, memberRows] = await Promise.all([
      getWifiSettings(),
      db ? db.query("SELECT id, code, password, profile, time_limit, status, created_at FROM vouchers ORDER BY id DESC LIMIT 200").then(([rows]) => rows as Record<string, unknown>[]) : [],
      db ? db.query("SELECT l.id, l.action, l.resource, l.detail, l.created_at, COALESCE(a.name, 'system') admin_name FROM audit_logs l LEFT JOIN admins a ON a.id=l.admin_id ORDER BY l.id DESC LIMIT 200").then(([rows]) => rows as Record<string, unknown>[]) : [],
      db ? db.query("SELECT id, full_name, phone, mac_address, username, profile, status, created_at FROM members ORDER BY id DESC LIMIT 500").then(([rows]) => rows as Record<string, unknown>[]) : [],
    ]);
    return {
      demo: false,
      router: {
        online: true, identity: identity[0]?.name || "MikroTik", version: r.version || "RouterOS",
        model: board[0]?.model || r["board-name"] || "MikroTik", uptime: r.uptime || "-",
        cpuLoad: num(r["cpu-load"]), memoryUsed: num(r["total-memory"]) - num(r["free-memory"]), memoryTotal: num(r["total-memory"]),
      },
      users, active, interfaces, profiles: profileRows.map((x) => x.name),
      packages: profileRows.map((x) => ({
        id: x[".id"],
        name: x.name,
        rateLimit: x["rate-limit"] || "",
        sessionTimeout: x["session-timeout"] || "",
        idleTimeout: x["idle-timeout"] || "none",
        sharedUsers: num(x["shared-users"] || "1"),
        isDefault: yes(x.default),
      })),
      vouchers: voucherRows.map((x) => ({
        id: Number(x.id), code: String(x.code), password: String(x.password), profile: String(x.profile),
        timeLimit: x.time_limit ? String(x.time_limit) : "",
        status: (active.some((session) => session.user === String(x.code)) ? "active" : String(x.status)) as VoucherItem["status"],
        createdAt: new Date(String(x.created_at)).toISOString(),
      })),
      logs: logRows.map((x) => ({
        id: Number(x.id), action: String(x.action), resource: String(x.resource),
        detail: typeof x.detail === "string" ? JSON.parse(x.detail) : (x.detail as AuditItem["detail"]),
        adminName: String(x.admin_name), createdAt: new Date(String(x.created_at)).toISOString(),
      })),
      members: memberRows.map((x) => ({
        id: Number(x.id), fullName: String(x.full_name), phone: String(x.phone), macAddress: String(x.mac_address),
        username: String(x.username), profile: String(x.profile), status: String(x.status),
        createdAt: new Date(String(x.created_at)).toISOString(),
      } as MemberItem)),
      settings,
      traffic: sampleWanTraffic(interfaceRows),
    };
  });
}

export async function addHotspotUser(input: { name: string; password: string; profile: string; limitUptime?: string; comment?: string }) {
  return withRouter((r) => r.command("/ip/hotspot/user/add", {
    name: input.name, password: input.password, profile: input.profile,
    "limit-uptime": input.limitUptime, comment: input.comment,
  }));
}

export async function upsertHotspotUser(input: { name: string; password: string; profile: string; limitUptime?: string; limitBytesTotal?: number; comment?: string }) {
  return withRouter(async (router) => {
    const users = await router.command("/ip/hotspot/user/print");
    const existing = users.find((row) => row.name === input.name);
    const params = {
      name: input.name,
      password: input.password,
      profile: input.profile,
      "limit-uptime": input.limitUptime,
      "limit-bytes-total": input.limitBytesTotal || undefined,
      comment: input.comment,
      disabled: false,
    };
    if (existing) {
      await router.command("/ip/hotspot/user/set", { ".id": existing[".id"], ...params });
      return existing[".id"];
    }
    const result = await router.command("/ip/hotspot/user/add", params);
    return result[0]?.[".id"] || "";
  });
}

export async function addHotspotProfile(input: { name: string; rateLimit?: string; sessionTimeout?: string; idleTimeout?: string; sharedUsers?: number }) {
  return withRouter((r) => r.command("/ip/hotspot/user/profile/add", {
    name: input.name, "rate-limit": input.rateLimit, "session-timeout": input.sessionTimeout,
    "idle-timeout": input.idleTimeout || "none", "shared-users": input.sharedUsers || 1,
  }));
}

export async function setHotspotProfile(id: string, input: { name?: string; rateLimit?: string; sessionTimeout?: string; idleTimeout?: string; sharedUsers?: number }) {
  return withRouter((r) => r.command("/ip/hotspot/user/profile/set", {
    ".id": id, name: input.name, "rate-limit": input.rateLimit, "session-timeout": input.sessionTimeout,
    "idle-timeout": input.idleTimeout, "shared-users": input.sharedUsers,
  }));
}

export async function removeHotspotProfile(id: string) {
  return withRouter((r) => r.command("/ip/hotspot/user/profile/remove", { ".id": id }));
}

export async function ensureHotspotProfile(input: { name: string; rateLimit: string; sessionTimeout: string; sharedUsers: number }) {
  return withRouter(async (router) => {
    const profiles = await router.command("/ip/hotspot/user/profile/print");
    const existing = profiles.find((row) => row.name === input.name);
    if (existing) return existing[".id"];
    const result = await router.command("/ip/hotspot/user/profile/add", {
      name: input.name, "rate-limit": input.rateLimit, "session-timeout": input.sessionTimeout,
      "idle-timeout": "none", "shared-users": input.sharedUsers, "add-mac-cookie": false,
    });
    return result[0]?.[".id"] || "";
  });
}

export async function syncFreePlan(input: { profile: string; rateLimit: string; sessionTimeout: string; sharedUsers: number; limitUptime: string; limitBytesTotal?: number | null }) {
  return withRouter(async (router) => {
    const profiles = await router.command("/ip/hotspot/user/profile/print");
    const existing = profiles.find((row) => row.name === input.profile);
    const profileParams = {
      name: input.profile,
      "rate-limit": input.rateLimit,
      "session-timeout": input.sessionTimeout,
      "idle-timeout": "none",
      "shared-users": input.sharedUsers,
      "add-mac-cookie": false,
    };
    if (existing) await router.command("/ip/hotspot/user/profile/set", { ".id": existing[".id"], ...profileParams });
    else await router.command("/ip/hotspot/user/profile/add", profileParams);

    const users = await router.command("/ip/hotspot/user/print");
    for (const user of users.filter((row) => row.comment?.startsWith("Self-register"))) {
      await router.command("/ip/hotspot/user/set", {
        ".id": user[".id"], profile: input.profile, "limit-uptime": input.limitUptime,
        "limit-bytes-total": input.limitBytesTotal || 0,
      });
    }
  });
}

export async function setHotspotUser(id: string, input: { disabled?: boolean; profile?: string; password?: string }) {
  return withRouter((r) => r.command("/ip/hotspot/user/set", { ".id": id, ...input }));
}

export async function removeHotspotUser(id: string) {
  return withRouter((r) => r.command("/ip/hotspot/user/remove", { ".id": id }));
}

export async function disconnectSession(id: string) {
  return withRouter((r) => r.command("/ip/hotspot/active/remove", { ".id": id }));
}

export async function testRouter() {
  return withRouter(async (r) => {
    const identity = await r.command("/system/identity/print");
    const resource = await r.command("/system/resource/print");
    return { identity: identity[0]?.name, version: resource[0]?.version, uptime: resource[0]?.uptime };
  });
}
