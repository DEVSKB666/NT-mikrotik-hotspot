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

export type DashboardData = {
  router: RouterStatus;
  users: HotspotUser[];
  active: ActiveSession[];
  interfaces: InterfaceItem[];
  profiles: string[];
  traffic: { time: string; download: number; upload: number }[];
  demo: boolean;
};
