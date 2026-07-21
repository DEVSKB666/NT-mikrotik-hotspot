import type { DashboardData } from "./types";

const names = ["guest-4821", "room-302", "voucher-7K2M", "cafe-table-8", "staff-nina", "guest-9157"];

export function demoDashboard(): DashboardData {
  const traffic = Array.from({ length: 12 }, (_, index) => ({
    time: `${String(8 + index).padStart(2, "0")}:00`,
    download: [18, 24, 31, 27, 46, 62, 75, 68, 84, 73, 52, 39][index],
    upload: [4, 6, 8, 7, 12, 15, 19, 17, 21, 18, 13, 9][index],
  }));
  return {
    demo: true,
    router: {
      online: true,
      identity: "NT-HOTSPOT-01",
      version: "6.49",
      model: "hAP ac²",
      uptime: "12d 08:41:26",
      cpuLoad: 23,
      memoryUsed: 74_300_000,
      memoryTotal: 128_000_000,
    },
    users: names.map((name, i) => ({
      id: `*${i + 1}`,
      name,
      profile: i === 4 ? "staff-unlimited" : i % 2 ? "daily-5mbps" : "guest-2h",
      uptime: ["1h24m", "3h18m", "42m", "2h09m", "8h12m", "12m"][i],
      bytesIn: [12, 38, 4, 19, 84, 2][i] * 1_048_576,
      bytesOut: [184, 560, 92, 312, 1240, 38][i] * 1_048_576,
      limitUptime: i % 2 ? "1d" : "2h",
      disabled: false,
      comment: i === 4 ? "พนักงาน" : "Voucher",
    })),
    active: names.slice(0, 4).map((user, i) => ({
      id: `*A${i}`,
      user,
      address: `10.10.0.${21 + i}`,
      macAddress: `A4:C3:F0:2${i}:8B:${10 + i}`,
      uptime: ["1h24m", "3h18m", "42m", "2h09m"][i],
      bytesIn: [12, 38, 4, 19][i] * 1_048_576,
      bytesOut: [184, 560, 92, 312][i] * 1_048_576,
      server: "hotspot1",
    })),
    interfaces: [
      { id: "*1", name: "ether1-WAN", type: "ether", running: true, disabled: false, rxByte: 8_240_000_000, txByte: 1_940_000_000 },
      { id: "*2", name: "bridge-HOTSPOT", type: "bridge", running: true, disabled: false, rxByte: 1_880_000_000, txByte: 7_920_000_000 },
      { id: "*3", name: "wlan1", type: "wlan", running: true, disabled: false, rxByte: 920_000_000, txByte: 3_140_000_000 },
    ],
    profiles: ["default", "guest-2h", "daily-5mbps", "staff-unlimited"],
    packages: [
      { id: "*0", name: "default", rateLimit: "", sessionTimeout: "", idleTimeout: "none", sharedUsers: 1, isDefault: true },
      { id: "*1", name: "free-wifi", rateLimit: "5M/5M", sessionTimeout: "1h", idleTimeout: "none", sharedUsers: 1, isDefault: false },
    ],
    vouchers: [],
    logs: [],
    members: [],
    settings: {
      brandName: "N&T Free WiFi", registrationEnabled: true, freeProfile: "free-wifi", freeLimitUptime: "2h",
      freeRateLimit: "5M/5M", freeSessionTimeout: "1h", freeSharedUsers: 1, freeDataLimit: null,
      supportText: "ติดต่อผู้ดูแลระบบ", termsUrl: "", privacyUrl: "",
    },
    traffic,
  };
}
