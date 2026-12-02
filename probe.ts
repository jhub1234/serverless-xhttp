/**
 * 哪吒探针 agent 引导（无 shell 版）。
 *
 * Prisma 沙箱没有 /bin/sh，所以不能像 app.js 那样 exec('nohup ./npm ...')：
 * 这里 下载裸二进制 → fs.chmodSync → spawn(bin, args)。进程退出 5 秒后重启。
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import axios from "axios";

const AGENT_URL = "https://amd64.ssss.nyc.mn/v1"; // nezha v1 agent 裸 ELF（eooce 生态通用源）

export type ProbeCfg = { server?: string; secret?: string; uuid?: string };

function yamlFor(cfg: ProbeCfg): string {
  return [
    `client_secret: ${cfg.secret}`,
    "debug: false",
    "disable_auto_update: true",
    "disable_command_execute: false",
    "disable_force_update: true",
    "disable_nat: true",
    "disable_send_query: false",
    "gpu: false",
    "insecure_tls: true",
    "ip_report_period: 1800",
    "report_delay: 4",
    `server: ${cfg.server}`,
    "skip_connection_count: true",
    "skip_procs_count: true",
    "temperature: false",
    "tls: false",
    "use_gitee_to_upgrade: false",
    "use_ipv6_country_code: false",
    cfg.uuid ? `uuid: ${cfg.uuid}` : "",
    "",
  ].filter((l) => l !== "").join("\n");
}

export function startProbe(cfg: ProbeCfg): void {
  if (!cfg.server || !cfg.secret) {
    console.log("[probe] NZ_SERVER / NZ_CLIENT_SECRET 未设置，跳过探针");
    return;
  }

  const dir = path.join(os.tmpdir(), "nz-agent");
  fs.mkdirSync(dir, { recursive: true });
  const bin = path.join(dir, "agent");
  const conf = path.join(dir, "config.yaml");
  fs.writeFileSync(conf, yamlFor(cfg));

  const launch = async () => {
    if (!fs.existsSync(bin) || fs.statSync(bin).size < 1_000_000) {
      console.log("[probe] downloading nezha agent ...");
      const res = await axios.get(AGENT_URL, {
        responseType: "arraybuffer",
        timeout: 60_000,
        maxContentLength: 64 * 1024 * 1024,
        headers: { "User-Agent": "Mozilla/5.0" },
      });
      fs.writeFileSync(bin, Buffer.from(res.data as ArrayBuffer));
      fs.chmodSync(bin, 0o755);
      console.log(`[probe] agent ready (${fs.statSync(bin).size} bytes)`);
    }

    const child = spawn(bin, ["-c", conf], {
      cwd: dir,
      env: { ...process.env, GOGC: "50" },
      stdio: ["ignore", "pipe", "pipe"],
    });
    const tag = (d: Buffer) => console.log("[probe] " + d.toString().trimEnd());
    child.stdout?.on("data", tag);
    child.stderr?.on("data", tag);
    child.on("error", (err) => console.log("[probe] spawn error: " + err.message));
    child.on("exit", (code, signal) => {
      console.log(`[probe] agent exited code=${code} signal=${signal}; restart in 5s`);
      setTimeout(() => {
        launch().catch((e) => console.log("[probe] relaunch failed: " + (e as Error).message));
      }, 5000);
    });
  };

  launch().catch((e) => console.log("[probe] start failed: " + (e as Error).message));
}
