import net from "node:net";
import tls from "node:tls";
import crypto from "node:crypto";

type Sentence = string[];

function encodeLength(length: number): Buffer {
  if (length < 0x80) return Buffer.from([length]);
  if (length < 0x4000) {
    length |= 0x8000;
    return Buffer.from([(length >> 8) & 0xff, length & 0xff]);
  }
  if (length < 0x20_0000) {
    length |= 0xc0_0000;
    return Buffer.from([(length >> 16) & 0xff, (length >> 8) & 0xff, length & 0xff]);
  }
  if (length < 0x1000_0000) {
    length |= 0xe000_0000;
    return Buffer.from([(length >> 24) & 0xff, (length >> 16) & 0xff, (length >> 8) & 0xff, length & 0xff]);
  }
  return Buffer.from([0xf0, (length >> 24) & 0xff, (length >> 16) & 0xff, (length >> 8) & 0xff, length & 0xff]);
}

function encodeSentence(words: string[]): Buffer {
  const chunks: Buffer[] = [];
  for (const word of words) {
    const data = Buffer.from(word, "utf8");
    chunks.push(encodeLength(data.length), data);
  }
  chunks.push(Buffer.from([0]));
  return Buffer.concat(chunks);
}

function readLength(buffer: Buffer, offset: number): { length: number; bytes: number } | null {
  if (offset >= buffer.length) return null;
  const first = buffer[offset];
  if ((first & 0x80) === 0) return { length: first, bytes: 1 };
  if ((first & 0xc0) === 0x80) {
    if (buffer.length < offset + 2) return null;
    return { length: ((first & 0x3f) << 8) | buffer[offset + 1], bytes: 2 };
  }
  if ((first & 0xe0) === 0xc0) {
    if (buffer.length < offset + 3) return null;
    return { length: ((first & 0x1f) << 16) | (buffer[offset + 1] << 8) | buffer[offset + 2], bytes: 3 };
  }
  if ((first & 0xf0) === 0xe0) {
    if (buffer.length < offset + 4) return null;
    return { length: ((first & 0x0f) << 24) | (buffer[offset + 1] << 16) | (buffer[offset + 2] << 8) | buffer[offset + 3], bytes: 4 };
  }
  if (buffer.length < offset + 5) return null;
  return { length: buffer.readUInt32BE(offset + 1), bytes: 5 };
}

function fields(sentence: Sentence): Record<string, string> {
  const row: Record<string, string> = {};
  for (const word of sentence.slice(1)) {
    if (!word.startsWith("=")) continue;
    const end = word.indexOf("=", 1);
    if (end > 0) row[word.slice(1, end)] = word.slice(end + 1);
  }
  return row;
}

export class RouterOSClient {
  private socket: net.Socket | tls.TLSSocket | null = null;
  private buffer = Buffer.alloc(0);
  private sentences: Sentence[] = [];
  private currentSentence: Sentence = [];
  private waiter: (() => void) | null = null;

  constructor(private config: { host: string; port: number; username: string; password: string; tls?: boolean; timeout?: number }) {}

  async connect() {
    const options = { host: this.config.host, port: this.config.port, rejectUnauthorized: false };
    this.socket = this.config.tls ? tls.connect(options) : net.connect(options);
    this.socket.setTimeout(this.config.timeout || 5000);
    this.socket.on("data", (chunk) => {
      this.buffer = Buffer.concat([this.buffer, Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)]);
      this.parse();
    });
    await new Promise<void>((resolve, reject) => {
      this.socket!.once("connect", resolve);
      this.socket!.once("error", reject);
      this.socket!.once("timeout", () => reject(new Error("RouterOS connection timed out")));
    });
    await this.login();
  }

  private parse() {
    let offset = 0;
    while (offset < this.buffer.length) {
      const info = readLength(this.buffer, offset);
      if (!info || this.buffer.length < offset + info.bytes + info.length) break;
      offset += info.bytes;
      if (info.length === 0) {
        if (this.currentSentence.length) this.sentences.push(this.currentSentence);
        this.currentSentence = [];
      } else {
        this.currentSentence.push(this.buffer.subarray(offset, offset + info.length).toString("utf8"));
        offset += info.length;
      }
    }
    if (offset) this.buffer = this.buffer.subarray(offset);
    if (this.waiter && this.sentences.length) {
      const wake = this.waiter;
      this.waiter = null;
      wake();
    }
  }

  private async nextSentence(): Promise<Sentence> {
    if (this.sentences.length) return this.sentences.shift()!;
    await new Promise<void>((resolve, reject) => {
      const wake = () => {
        clearTimeout(timer);
        resolve();
      };
      const timer = setTimeout(() => {
        if (this.waiter === wake) this.waiter = null;
        reject(new Error("RouterOS did not respond in time"));
      }, this.config.timeout || 5000);
      this.waiter = wake;
    });
    return this.sentences.shift()!;
  }

  private write(words: string[]) {
    this.socket?.write(encodeSentence(words));
  }

  private async login() {
    this.write(["/login", `=name=${this.config.username}`, `=password=${this.config.password}`]);
    let reply = await this.nextSentence();
    if (reply[0] === "!done") {
      const challenge = fields(reply).ret;
      if (!challenge) return;
      const response = crypto
        .createHash("md5")
        .update(Buffer.concat([Buffer.from([0]), Buffer.from(this.config.password), Buffer.from(challenge, "hex")]))
        .digest("hex");
      this.write(["/login", `=name=${this.config.username}`, `=response=00${response}`]);
      reply = await this.nextSentence();
      if (reply[0] === "!done") return;
    }
    throw new Error(fields(reply).message || "RouterOS login failed");
  }

  async command(path: string, params: Record<string, string | number | boolean | undefined> = {}) {
    const words = [path];
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined) words.push(`=${key}=${String(value)}`);
    }
    this.write(words);
    const rows: Record<string, string>[] = [];
    while (true) {
      const sentence = await this.nextSentence();
      if (sentence[0] === "!re") rows.push(fields(sentence));
      if (sentence[0] === "!trap" || sentence[0] === "!fatal") throw new Error(fields(sentence).message || "RouterOS command failed");
      if (sentence[0] === "!done") return rows;
    }
  }

  close() {
    this.socket?.end();
    this.socket?.destroy();
    this.socket = null;
  }
}

export async function withRouter<T>(run: (client: RouterOSClient) => Promise<T>): Promise<T> {
  const client = new RouterOSClient({
    host: process.env.MIKROTIK_HOST || "192.168.200.1",
    port: Number(process.env.MIKROTIK_PORT || 8728),
    username: process.env.MIKROTIK_USERNAME || "",
    password: process.env.MIKROTIK_PASSWORD || "",
    tls: process.env.MIKROTIK_TLS === "true",
    timeout: Number(process.env.MIKROTIK_TIMEOUT_MS || 5000),
  });
  try {
    await client.connect();
    return await run(client);
  } finally {
    client.close();
  }
}
