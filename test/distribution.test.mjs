import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { validateRecord, replayAndVerify } from "../cloudflare/game-record-ingest/src/index.mjs";

const require = createRequire(import.meta.url);
const E = require("../public/engine.js");
const L = require("../public/engine-r002.js");
const G = require("../public/game-record.js");
const Replay = require("../public/game-record-replay.js");
const read = p => fs.readFileSync(p, "utf8");
const files = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" }).split("\0").filter(Boolean);
const tracked = new Set(files);
const origin = "https://distribution.example";
const aliases = { "/": "/index.html", "/rules": "/rules.html", "/rules/complete": "/rules/complete.html", "/privacy": "/privacy.html" };
const served = p => "public" + (aliases[p] || p);
const exists = p => assert.ok(tracked.has(p), "Missing tracked file: " + p);

test("distribution has no references to archived research locations or embedded private credentials", () => {
  const blocked = /github\.com\/nkkmd\/bao-la-kiswahili-game(?:[\/?#"'\s]|$)|drive\.google\.com|colab\.research\.google\.com|\/home\/[^/\s]+\/|\/mnt\/[a-z]\/|\\\\wsl(?:\.localhost|\$)/i;
  const credential = /-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----|gh[pousr]_[a-zA-Z0-9]{30,}|github_pat_[a-zA-Z0-9_]{40,}/;
  for (const p of files.filter(p => !p.startsWith("test/") && !p.startsWith(".github/"))) {
    const s = read(p);
    assert.ok(!blocked.test(s), "Archived research reference: " + p);
    assert.ok(!credential.test(s), "Possible embedded private credential: " + p);
    assert.ok(!/(?:^|\/)(?:\.env(?:\..*)?|\.dev\.vars(?:\..*)?)$/.test(p), "Credential file: " + p);
  }
  assert.equal(JSON.parse(read("cloudflare/game-record-ingest/wrangler.jsonc")).vars.COLLECTION_ENABLED, "false");
});

test("all local documentation links resolve to tracked files and report anchors", () => {
  for (const p of files.filter(p => p.endsWith(".md"))) {
    const text = read(p);
    for (const m of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      const target = m[1];
      if (/^(https?:|mailto:)/.test(target)) continue;
      if (target.startsWith("#")) {
        const headings = text.split("\n").filter(x => /^#+ /.test(x)).map(x => x.replace(/^#+ /, "").toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, "").replace(/\s/g, "-"));
        assert.ok(headings.includes(decodeURIComponent(target.slice(1))), p + ": " + target);
      } else {
        exists(path.posix.normalize(path.posix.join(path.posix.dirname(p), decodeURIComponent(target.split("#")[0]))));
      }
    }
  }
});

test("all local page references, fragments, manifest icons and precache paths resolve", () => {
  const appVersion = read("public/index.html").match(/class="app-version"[^>]*>(v\d+\.\d+\.\d+)<\/span>/)?.[1];
  assert.equal(appVersion, "v0.6.1");
  assert.ok(read("README.md").includes("アプリのバージョン：`" + appVersion + "`"));
  const cacheName = read("public/service-worker.js").match(/const CACHE = "([^"]+)";/)?.[1];
  assert.equal(cacheName, "bao-la-kiswahili-v61");
  assert.ok(read("doc/DEPLOYMENT.md").includes("`" + appVersion + "` に対応するキャッシュ識別子は `" + cacheName + "`"));
  const pages = ["/", "/rules", "/rules/complete", "/privacy"];
  for (const route of pages) {
    const p = served(route);
    const html = read(p);
    for (const [, raw] of html.matchAll(/\b(?:src|href)=["']([^"']+)["']/g)) {
      if (raw === "#") continue;
      const u = new URL(raw, origin + route);
      if (u.origin !== origin) continue;
      const target = served(u.pathname);
      exists(target);
      if (u.hash && target.endsWith(".html")) {
        const id = decodeURIComponent(u.hash.slice(1));
        assert.ok([...read(target).matchAll(/\bid=["']([^"']+)["']/g)].some(m => m[1] === id), p + ": missing fragment " + raw);
      }
    }
  }
  const manifest = JSON.parse(read("public/manifest.webmanifest"));
  for (const icon of manifest.icons) exists(served(new URL(icon.src, origin + "/").pathname));
  const precache = vm.runInNewContext(read("public/service-worker.js") + "\nFILES;", { URL, self: { registration: { scope: origin + "/" }, addEventListener() {} } });
  for (const p of precache) exists(served(new URL(p, origin + "/").pathname));
  for (const route of pages) assert.ok(precache.some(p => new URL(p, origin + "/").pathname === route), "Uncached page: " + route);
  for (const p of files.filter(p => /^public\/(?:.*\.(?:js|css|svg)|manifest\.webmanifest)$/.test(p))) {
    assert.ok(precache.some(x => served(new URL(x, origin + "/").pathname) === p) || p === "public/service-worker.js", "Uncached asset: " + p);
  }
});

test("takasia E30 activates, restricts the starting pit, stops sowing and conserves seeds", () => {
  const s = { pits: [[[0,2,0,0,0,0,2,0],[0,0,2,2,0,2,6,4]],[[1,0,1,2,10,0,0,10],[2,2,8,4,1,2,1,0]]], reserve:[0,0], houseOwned:[false,false], player:0, phase:"mtaji", winner:null, reason:"", turn:1, pending:[0,0], takasia:null };
  const m = { row:0,index:6,direction:"left",type:"takata",phase:"mtaji" };
  const a = E.applyMove(s, m);
  assert.deepEqual(a.state.takasia, { player:1,index:3 });
  assert.ok(a.events.some(e => e.kind === "takasia" && e.action === "activate"));
  const legal = E.moveVariants(a.state);
  assert.ok(!legal.some(m => m.row === 0 && m.index === 3));
  const reply = legal.find(m => m.row === 0 && m.index === 7 && m.direction === "left");
  assert.ok(reply);
  const b = E.applyMove(a.state, reply), c = E.applyMoveForSearch(a.state, reply);
  assert.ok(b.events.some(e => e.kind === "takasia" && e.action === "stop"));
  assert.deepEqual(b.state, c.state);
  assert.deepEqual(b.state.pits[1], [[3,2,3,5,1,3,0,2],[4,4,1,6,3,4,3,0]]);
  assert.equal(b.state.pits.flat(2).reduce((a,b) => a+b,0) + b.state.reserve.reduce((a,b) => a+b,0) + b.state.pending.reduce((a,b) => a+b,0), 64);
});

test("public AI-GEN4 worker selects legal moves in all four levels without external services", () => {
  let handler, response;
  const sandbox = { console, performance, structuredClone, URL, addEventListener(type, cb) { if (type === "message") handler = cb; }, postMessage(value) { response = value; } };
  sandbox.self = sandbox;
  const context = vm.createContext(sandbox);
  sandbox.importScripts = (...paths) => paths.forEach(p => vm.runInContext(read(path.posix.join("public",p)), context));
  vm.runInContext(read("public/ai-release-worker.js"), context);
  assert.equal(sandbox.BaoReleaseConfig.RELEASE_ID, "AI-GEN4-RELEASE-001");
  for (const level of ["easy","normal","hard","expert"]) {
    const state = E.initialState();
    const options = { ...sandbox.BaoReleaseConfig.searchOptions(level, {}, state), maxDepth:2, timeLimitMs:5000 };
    handler({ data: { type:"search", id:level, state, level, options, ruleRevision:"BAO-RULES-V0.2.0-TAKASIA-001" } });
    assert.equal(response.type,"result",JSON.stringify(response));
    assert.equal(response.id,level);
    assert.equal(response.ruleRevision,"BAO-RULES-V0.2.0-TAKASIA-001");
    assert.ok(response.move);
    assert.doesNotThrow(() => E.applyMove(state,response.move));
    if (["hard","expert"].includes(level)) {
      assert.equal(response.stats.evaluationCandidate,"PBAI-C015-v1");
      assert.equal(response.stats.evaluationFallback,false);
    }
  }
});

test("complete v1 and v2 records replay locally and pass Worker validation; mixed versions fail", () => {
  for (const [version, engine] of [[1,L],[2,E]]) {
    let state = engine.initialState();
    const record = G.createRecord(state,{ mode:"computer", humanSide:"south", ai:{difficulty:"normal",generation:"AI-GEN4",releaseId:"AI-GEN4-RELEASE-001"} },version);
    for (let i=0; state.winner===null && i<384; i++) {
      const m=engine.moveVariants(state)[0]; assert.ok(m); G.appendMove(record,state,m); state=engine.applyMove(state,m).state;
    }
    assert.notEqual(state.winner,null); G.finalize(record,state);
    assert.equal(record.version,version); assert.equal(validateRecord(record),true); assert.equal(replayAndVerify(record),true);
    assert.equal(Replay.samePosition(Replay.buildSession(record,E).states.at(-1),state),true);
    const invalid=structuredClone(record);
    if(version===1) invalid.initialPosition.takasia=null; else delete invalid.initialPosition.takasia;
    assert.throws(() => validateRecord(invalid));
  }
});
