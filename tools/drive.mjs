// Usage: node drive.mjs <mode: no-preference|reduce> <port>
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const [mode = "no-preference", port = "8098"] = process.argv.slice(2);
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "apogee-test-"));
const chrome = spawn(CHROME, [`--user-data-dir=${profile}`, "--headless=new", "--remote-debugging-port=0", "--no-first-run",
  "--no-default-browser-check", "--disable-extensions", "--window-size=800,900", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
async function cleanup() {
  try { ws?.close(); } catch {}
  try { process.kill(chrome.pid); } catch {}
  await sleep(1500);
  try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }); } catch (e) { console.log("PROFILE_LEFT", profile, e.message); }
}
try {
  const portFile = path.join(profile, "DevToolsActivePort");
  for (let i = 0; i < 100 && !fs.existsSync(portFile); i++) await sleep(100);
  let text = "";
  for (let i = 0; i < 50 && !text.includes("\n"); i++) { try { text = fs.readFileSync(portFile, "utf8"); } catch { await sleep(100); } }
  const [dport, wsPath] = text.split("\n");
  ws = new WebSocket(`ws://127.0.0.1:${dport}${wsPath.trim()}`);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0;
  const pending = new Map();
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
    else if (msg.method === "Runtime.bindingCalled" && msg.params.name === "apogeeKey") pressKey(msg.params.payload, msg.sessionId);
  };
  const send = (method, params = {}, sessionId) => new Promise((res) => { const n = ++id; pending.set(n, res); ws.send(JSON.stringify({ id: n, method, params, sessionId })); });
  // A rule that needs a real key press (a scripted key event never activates a button) calls window.apogeeKey("Enter")
  // or ("Space"); the press goes to whatever has focus in the page. Without this driver the function does not exist.
  const KEYS = { Enter: { key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" }, Space: { key: " ", code: "Space", windowsVirtualKeyCode: 32, text: " " } };
  const pressKey = async (name, sid) => {
    const key = KEYS[name];
    if (!key) return;
    await send("Input.dispatchKeyEvent", { type: "keyDown", ...key }, sid);
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: key.key, code: key.code, windowsVirtualKeyCode: key.windowsVirtualKeyCode }, sid);
  };
  const { result: { targetId } } = await send("Target.createTarget", { url: "about:blank" });
  const { result: { sessionId } } = await send("Target.attachToTarget", { targetId, flatten: true });
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: mode }] }, sessionId);
  await send("Runtime.enable", {}, sessionId);
  await send("Runtime.addBinding", { name: "apogeeKey" }, sessionId);
  await send("Page.navigate", { url: `http://127.0.0.1:${port}/tests/browser/index.html` }, sessionId);
  const evalJs = async (expr) => (await send("Runtime.evaluate", { expression: expr, returnByValue: true }, sessionId)).result?.result?.value;
  let done = false;
  for (let i = 0; i < 480 && !done; i++) {
    await sleep(1000);
    done = await evalJs(`(() => { const b = document.querySelector("#rerun"), s = document.querySelector("#summary"); return !!b && !b.disabled && !!s && s.textContent !== "Running…"; })()`);
  }
  const summary = await evalJs(`document.querySelector("#summary")?.textContent`);
  const report = await evalJs(`document.querySelector("#report")?.textContent`);
  const reduced = await evalJs(`matchMedia("(prefers-reduced-motion: reduce)").matches`);
  console.log(`MODE ${mode} reduced=${reduced} done=${done}`);
  console.log(`SUMMARY ${summary}`);
  const lines = (report ?? "").split("\n");
  const results = lines.filter((l) => l.startsWith("PASS ") || l.startsWith("FAIL "));
  const fails = results.map((l, i) => [i + 1, l]).filter(([, l]) => l.startsWith("FAIL "));
  console.log(`RESULTS ${results.length} FAIL_LINES ${fails.length}`);
  for (const [n, l] of fails) console.log(`#${n} ${l}`);
  results.forEach((l, i) => { if (l.includes("picker sheet: a fresh list read")) console.log(`NEWRULE #${i + 1} ${l}`); });
  try { await send("Browser.close"); } catch {}
} finally {
  await cleanup();
}
