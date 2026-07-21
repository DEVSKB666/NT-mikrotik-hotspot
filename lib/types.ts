export type RouterStatus = {
  online: boolean;
  identity: string;
  version: string;
  model: string;
  uptime: string;
  cpuLoad: number;
  memoryUsed: number;
  memoryTotal: number;
};

export type HotspotUser = {
  id: string;
  name: string;
  profile: string;
  uptime: string;
  bytesIn: number;
  bytesOut: number;
  limitUptime?: string;
  disabled: boolean;
  comment?: string;
};

export type ActiveSession = {
  id: string;
  user: string;
  address: string;
  macAddress: string;
  uptime: string;
  bytesIn: number;
  bytesOut: number;
  server: string;
};

export type InterfaceItem = {
  id: string;
  name: string;
  type: string;
  running: boolean;
  disabled: boolean;
  rxByte: number;
  txByte: number;
};

export type HotspotProfile = {
  id: string;
  name: string;
  rateLimit: string;
  sessionTimeout: string;
  idleTimeout: string;
  sharedUsers: number;
  isDefault: boolean;
};

export type VoucherItem = {
  id: number;
  code: string;
  password: string;
  profile: string;
  timeLimit: string;
  status: "available" | "active" | "expired" | "disabled";
  createdAt: string;
};

export type AuditItem = {
  id: number;
  action: string;
  resource: string;
  detail: Record<string, unknown> | null;
  adminName: string;
  createdAt: string;
};

export type MemberItem = {
  id: number;
  fullName: string;
  phone: string;
  macAddress: string;
  username: string;
  profile: string;
  status: string;
  createdAt: string;
};

export type DashboardData = {
  router: RouterStatus;
  users: HotspotUser[];
  active: ActiveSession[];
  interfaces: InterfaceItem[];
  profiles: string[];
  packages: HotspotProfile[];
  vouchers: VoucherItem[];
  logs: AuditItem[];
  members: MemberItem[];
  settings: import("./settings").WifiSettings;
  traffic: { time: string; download: number; upload: number }[];
  demo: boolean;
};
