import { demoDashboard } from "../demo";
import type { ActiveSession, DashboardData, HotspotUser, InterfaceItem } from "../types";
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
    return {
      demo: false,
      router: {
        online: true, identity: identity[0]?.name || "MikroTik", version: r.version || "RouterOS",
        model: board[0]?.model || r["board-name"] || "MikroTik", uptime: r.uptime || "-",
        cpuLoad: num(r["cpu-load"]), memoryUsed: num(r["total-memory"]) - num(r["free-memory"]), memoryTotal: num(r["total-memory"]),
      },
      users, active, interfaces, profiles: profileRows.map((x) => x.name),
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
