import type { RowDataPacket } from "mysql2";
import { getDb } from "./db";

export type WifiSettings = {
  brandName: string;
  registrationEnabled: boolean;
  freeProfile: string;
  freeLimitUptime: string;
  freeRateLimit: string;
  freeSessionTimeout: string;
  freeSharedUsers: number;
  freeDataLimit: number | null;
  supportText: string;
  termsUrl: string;
  privacyUrl: string;
};

export const defaultWifiSettings: WifiSettings = {
  brandName: "N&T Free WiFi",
  registrationEnabled: true,
  freeProfile: "free-wifi",
  freeLimitUptime: "2h",
  freeRateLimit: "5M/5M",
  freeSessionTimeout: "1h",
  freeSharedUsers: 1,
  freeDataLimit: null,
  supportText: "ติดต่อผู้ดูแลระบบ",
  termsUrl: "",
  privacyUrl: "",
};

type SettingsRow = RowDataPacket & {
  brand_name: string;
  registration_enabled: number;
  free_profile: string;
  free_limit_uptime: string;
  free_rate_limit: string;
  free_session_timeout: string;
  free_shared_users: number;
  free_data_limit: number | null;
  support_text: string;
  terms_url: string | null;
  privacy_url: string | null;
};

export async function getWifiSettings(): Promise<WifiSettings> {
  const db = getDb();
  if (!db) return defaultWifiSettings;
  const [rows] = await db.query<SettingsRow[]>("SELECT * FROM wifi_settings WHERE id=1 LIMIT 1");
  const row = rows[0];
  if (!row) return defaultWifiSettings;
  return {
    brandName: row.brand_name,
    registrationEnabled: Boolean(row.registration_enabled),
    freeProfile: row.free_profile,
    freeLimitUptime: row.free_limit_uptime,
    freeRateLimit: row.free_rate_limit,
    freeSessionTimeout: row.free_session_timeout,
    freeSharedUsers: Number(row.free_shared_users),
    freeDataLimit: row.free_data_limit === null ? null : Number(row.free_data_limit),
    supportText: row.support_text,
    termsUrl: row.terms_url || "",
    privacyUrl: row.privacy_url || "",
  };
}
