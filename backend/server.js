import { createServer } from "node:http";
import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { mkdir, readFile, writeFile, rename, unlink } from "node:fs/promises";
import path from "node:path";

const scrypt = promisify(scryptCallback);
const root = path.resolve("data");
const uploadRoot = path.join(root, "uploads");
const dbFile = path.join(root, "db.json");
const port = Number(process.env.API_PORT || 4174);
const maxUpload = 100 * 1024 * 1024;
const seed = [
  { id: "seed-shadow-city", title: "Kölgə şəhəri", maker: "Nox Studio", category: "Oyunlar", kind: "PC / Web", status: "Demo hazırdır", description: "Bakının gecə atmosferindən ilhamlanan hekayəvi indie oyun.", emoji: "🌃", color: "#5547a7", tags: ["Indie", "Story"], url: "", files: [], stars: [], views: 0, comments: [] },
  { id: "seed-promptlab", title: "PromptLab AZ", maker: "Rauf Məmmədov", category: "AI alətləri", kind: "Web tətbiqi", status: "İstifadəyə açıq", description: "Azərbaycan dilində prompt yaratmaq və saxlamaq üçün ağıllı iş masası.", emoji: "✳️", color: "#d6f45b", tags: ["AI", "Productivity"], url: "", files: [], stars: [], views: 0, comments: [] },
  { id: "seed-baku-drift", title: "Baku Drift", maker: "Pixel Garage", category: "Oyunlar", kind: "Mobil oyun", status: "Beta", description: "Şəhər küçələrində drift, avtomobil seçimi və lokal leaderboard.", emoji: "🏎️", color: "#e85b3d", tags: ["Racing", "Mobile"], url: "", files: [], stars: [], views: 0, comments: [] },
  { id: "seed-speech", title: "Səsdən mətnə", maker: "SözLab", category: "AI alətləri", kind: "Web tətbiqi", status: "İstifadəyə açıq", description: "Azərbaycan dilində səs yazılarını sürətli mətnə çevirən alət.", emoji: "🎙️", color: "#4c9e9b", tags: ["AI", "Utility"], url: "", files: [], stars: [], views: 0, comments: [] },
  { id: "seed-mini-planet", title: "Mini Planet", maker: "Lalə Creative", category: "Kreativ", kind: "Digital experience", status: "Yeni buraxılış", description: "Uşaqlar üçün interaktiv rəngləmə və kiçik animasiya dünyası.", emoji: "🪐", color: "#e4a2ce", tags: ["Creative", "Kids"], url: "", files: [], stars: [], views: 0, comments: [] },
  { id: "seed-qonaq", title: "Qonaq.im", maker: "Alik Studio", category: "Tətbiqlər", kind: "SaaS", status: "Test mərhələsi", description: "Kiçik hotellər üçün sadə rezervasiya və qonaq idarəetmə sistemi.", emoji: "🏨", color: "#6e9fe3", tags: ["Hospitality", "SaaS"], url: "", files: [], stars: [], views: 0, comments: [] }
];

await mkdir(uploadRoot, { recursive: true });
let db;
try { db = JSON.parse(await readFile(dbFile, "utf8")); }
catch { db = { users: [], sessions: {}, projects: seed }; await persist(); }
if (!Array.isArray(db.projects)) db.projects = seed;
if (!Array.isArray(db.users)) db.users = [];
if (!db.sessions || typeof db.sessions !== "object") db.sessions = {};
if (!Array.isArray(db.uploads)) db.uploads = [];

async function persist() {
  const tmp = `${dbFile}.tmp`;
  await writeFile(tmp, JSON.stringify(db, null, 2), "utf8");
  await rename(tmp, dbFile);
}
function send(res, status, body) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  res.end(JSON.stringify(body));
}
async function jsonBody(req, limit = 1024 * 1024) {
  const chunks = []; let size = 0;
  for await (const chunk of req) { size += chunk.length; if (size > limit) throw Object.assign(new Error("Sorğu həddən böyükdür."), { status: 413 }); chunks.push(chunk); }
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"); }
  catch { throw Object.assign(new Error("JSON formatı yanlışdır."), { status: 400 }); }
}
function publicUser(user) { return { id: user.id, name: user.name, username: user.username || `user_${user.id.slice(0, 8)}`, email: user.email, createdAt: user.createdAt }; }
function bearer(req) { return (req.headers.authorization || "").replace(/^Bearer\s+/i, ""); }
function currentUser(req) { const id = db.sessions[bearer(req)]; return db.users.find(user => user.id === id) || null; }
function requireUser(req) { const user = currentUser(req); if (!user) throw Object.assign(new Error("Davam etmək üçün hesabına daxil ol."), { status: 401 }); return user; }
async function passwordMatches(user, password) {
  const candidate = Buffer.from(await scrypt(String(password || ""), user.salt, 64));
  return timingSafeEqual(candidate, Buffer.from(user.hash, "hex"));
}
function safeProject(project, viewerId = "") {
  return { ...project, starCount: project.stars.length, starred: Boolean(viewerId && project.stars.includes(viewerId)), comments: project.comments || [], commentCount: (project.comments || []).length };
}
function stats() {
  return { projectCount: db.projects.length, userCount: db.users.length,
    totalViews: db.projects.reduce((sum, project) => sum + (project.views || 0), 0),
    totalStars: db.projects.reduce((sum, project) => sum + project.stars.length, 0),
    totalClicks: db.projects.reduce((sum, project) => sum + (project.clicks || 0), 0) };
}
function byAttention(a, b) { return (b.stars.length * 5 + (b.views || 0) + (b.clicks || 0) * 3) - (a.stars.length * 5 + (a.views || 0) + (a.clicks || 0) * 3); }
function safeFilename(raw) {
  const clean = path.basename(String(raw || "file")).normalize("NFKC").replace(/[^\p{L}\p{N}._-]+/gu, "_").slice(0, 150);
  return clean || "file";
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://127.0.0.1");
    const user = currentUser(req);
    if (req.method === "GET" && url.pathname === "/api/bootstrap") {
      const projects = [...db.projects].sort(byAttention).map(project => safeProject(project, user?.id));
      return send(res, 200, { projects, stats: stats(), user: user ? publicUser(user) : null });
    }
    if (req.method === "POST" && url.pathname === "/api/register") {
      const input = await jsonBody(req);
      const name = String(input.name || "").trim().slice(0, 70);
      const username = String(input.username || "").trim().replace(/^@/, "").toLowerCase();
      const email = String(input.email || "").trim().toLowerCase().slice(0, 254);
      const password = String(input.password || "");
      if (name.split(/\s+/).length < 2 || !/^[a-z0-9_]{3,24}$/.test(username) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 10 || password.length > 200)
        return send(res, 400, { error: "Ad və soyadı, 3–24 simvolluq unikal username-i, e-poçtu daxil et; parol ən azı 10 simvol olmalıdır." });
      if (db.users.some(item => item.email === email)) return send(res, 409, { error: "Bu e-poçtla hesab artıq mövcuddur." });
      if (db.users.some(item => item.username === username)) return send(res, 409, { error: "Bu username artıq istifadə olunur." });
      const salt = randomBytes(16).toString("hex");
      const hash = (await scrypt(password, salt, 64)).toString("hex");
      const created = { id: randomBytes(16).toString("hex"), name, username, email, salt, hash, createdAt: new Date().toISOString() };
      db.users.push(created);
      const token = randomBytes(32).toString("hex"); db.sessions[token] = created.id;
      await persist(); return send(res, 201, { token, user: publicUser(created) });
    }
    if (req.method === "POST" && url.pathname === "/api/login") {
      const input = await jsonBody(req);
      const account = db.users.find(item => item.email === String(input.email || "").trim().toLowerCase());
      if (!account) return send(res, 401, { error: "E-poçt və ya parol düzgün deyil." });
      const candidate = Buffer.from(await scrypt(String(input.password || ""), account.salt, 64));
      if (!timingSafeEqual(candidate, Buffer.from(account.hash, "hex"))) return send(res, 401, { error: "E-poçt və ya parol düzgün deyil." });
      const token = randomBytes(32).toString("hex"); db.sessions[token] = account.id; await persist();
      return send(res, 200, { token, user: publicUser(account) });
    }
    if (req.method === "POST" && url.pathname === "/api/logout") {
      delete db.sessions[bearer(req)]; await persist(); return send(res, 200, { ok: true });
    }
    if (url.pathname === "/api/account" && req.method === "PATCH") {
      const account = requireUser(req); const input = await jsonBody(req);
      if (!await passwordMatches(account, input.currentPassword)) return send(res, 401, { error: "Dəyişikliyi təsdiqləmək üçün cari parolunu yaz." });
      const name = input.name === undefined ? account.name : String(input.name).trim().slice(0, 70);
      const username = input.username === undefined ? (account.username || `user_${account.id.slice(0, 8)}`) : String(input.username).trim().replace(/^@/, "").toLowerCase();
      const email = input.email === undefined ? account.email : String(input.email).trim().toLowerCase().slice(0, 254);
      if (name.split(/\s+/).length < 2 || !/^[a-z0-9_]{3,24}$/.test(username) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return send(res, 400, { error: "Ad və soyadı, 3–24 simvolluq username-i və e-poçtu düzgün daxil et." });
      if (db.users.some(item => item.id !== account.id && item.email === email)) return send(res, 409, { error: "Bu e-poçt başqa hesabda istifadə olunur." });
      if (db.users.some(item => item.id !== account.id && (item.username || `user_${item.id.slice(0, 8)}`) === username)) return send(res, 409, { error: "Bu username artıq istifadə olunur." });
      const nextPassword = String(input.newPassword || "");
      if (nextPassword && (nextPassword.length < 10 || nextPassword.length > 200)) return send(res, 400, { error: "Yeni parol 10–200 simvol olmalıdır." });
      account.name = name; account.username = username; account.email = email;
      if (nextPassword) { account.salt = randomBytes(16).toString("hex"); account.hash = (await scrypt(nextPassword, account.salt, 64)).toString("hex"); }
      for (const project of db.projects) if (project.creatorId === account.id) project.maker = name;
      await persist(); return send(res, 200, { user: publicUser(account) });
    }
    if (req.method === "GET" && url.pathname === "/api/account/projects") {
      const owner = requireUser(req);
      const projects = db.projects.filter(project => project.creatorId === owner.id).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).map(project => safeProject(project, owner.id));
      return send(res, 200, { projects, stats: { projectCount: projects.length, views: projects.reduce((n, p) => n + (p.views || 0), 0), clicks: projects.reduce((n, p) => n + (p.clicks || 0), 0), stars: projects.reduce((n, p) => n + p.stars.length, 0), comments: projects.reduce((n, p) => n + (p.comments || []).length, 0) } });
    }
    if (req.method === "POST" && url.pathname === "/api/upload") {
      const uploader = requireUser(req);
      const filename = safeFilename(decodeURIComponent(req.headers["x-file-name"] || "file"));
      const type = String(req.headers["content-type"] || "application/octet-stream").slice(0, 200);
      const chunks = []; let size = 0;
      for await (const chunk of req) { size += chunk.length; if (size > maxUpload) return send(res, 413, { error: "Bir fayl üçün maksimum ölçü 100 MB-dır." }); chunks.push(chunk); }
      if (!size) return send(res, 400, { error: "Boş fayl yükləmək olmur." });
      const id = randomBytes(16).toString("hex");
      await writeFile(path.join(uploadRoot, id), Buffer.concat(chunks), { flag: "wx" });
      db.uploads.push({ id, name: filename, type, size, uploaderId: uploader.id, createdAt: new Date().toISOString() }); await persist();
      return send(res, 201, { id, name: filename, type, size, uploadedBy: uploader.id });
    }
    if (req.method === "POST" && url.pathname === "/api/projects") {
      const creator = requireUser(req); const input = await jsonBody(req);
      const title = String(input.title || "").trim().slice(0, 100);
      const description = String(input.description || "").trim().slice(0, 1200);
      const category = String(input.category || "");
      if (title.length < 2 || description.length < 15 || !["Oyunlar", "Tətbiqlər", "AI alətləri", "Kreativ"].includes(category))
        return send(res, 400, { error: "Layihənin adını, kateqoriyasını və ən azı 15 simvolluq təsvirini doldur." });
      const projectUrl = String(input.url || "").trim().slice(0, 1000);
      if (projectUrl) {
        try { const parsed = new URL(projectUrl); if (!["http:", "https:"].includes(parsed.protocol)) throw new Error(); }
        catch { return send(res, 400, { error: "Layihə linki http:// və ya https:// ilə başlamalıdır." }); }
      }
      const files = Array.isArray(input.files) ? input.files.slice(0, 12).map(file => db.uploads.find(item => item.id === String(file.id) && item.uploaderId === creator.id)).filter(Boolean).map(file => ({ id: file.id, name: file.name, type: file.type, size: file.size })) : [];
      const coverFile = input.coverFileId ? db.uploads.find(item => item.id === String(input.coverFileId) && item.uploaderId === creator.id && item.type.startsWith("image/")) : null;
      if (input.coverFileId && !coverFile) return send(res, 400, { error: "Layihə şəkli hesabına yüklənmiş şəkil faylı olmalıdır." });
      const project = { id: randomBytes(12).toString("hex"), title, maker: creator.name, creatorId: creator.id, category,
        kind: String(input.kind || "Rəqəmsal layihə").slice(0, 80), status: "Yoxlamadadır", description,
        emoji: String(input.emoji || "✳️").slice(0, 8), color: "#667a45", tags: [], url: projectUrl,
        cover: coverFile ? { id: coverFile.id, name: coverFile.name, type: coverFile.type, size: coverFile.size } : null,
        files, stars: [], views: 0, clicks: 0, comments: [], createdAt: new Date().toISOString() };
      db.projects.push(project); await persist(); return send(res, 201, { project: safeProject(project, creator.id), stats: stats() });
    }
    const projectRoute = url.pathname.match(/^\/api\/projects\/([^/]+)$/);
    if (req.method === "DELETE" && projectRoute) {
      const owner = requireUser(req);
      const index = db.projects.findIndex(project => project.id === projectRoute[1]);
      if (index < 0) return send(res, 404, { error: "Layihə tapılmadı." });
      const project = db.projects[index];
      if (project.creatorId !== owner.id) return send(res, 403, { error: "Yalnız layihə sahibi onu silə bilər." });
      db.projects.splice(index, 1);
      const referenced = new Set(db.projects.flatMap(item => [...(item.files || []).map(file => file.id), item.cover?.id].filter(Boolean)));
      for (const file of [...(project.files || []), ...(project.cover ? [project.cover] : [])]) {
        if (!referenced.has(file.id)) {
          db.uploads = db.uploads.filter(item => item.id !== file.id);
          try { await unlink(path.join(uploadRoot, file.id)); } catch {}
        }
      }
      await persist(); return send(res, 200, { ok: true, stats: stats() });
    }
    const match = url.pathname.match(/^\/api\/projects\/([^/]+)\/(star|view|click|comments)$/);
    if (match) {
      const project = db.projects.find(item => item.id === match[1]);
      if (!project) return send(res, 404, { error: "Layihə tapılmadı." });
      if (req.method === "POST" && match[2] === "view") {
        project.views = (project.views || 0) + 1; await persist(); return send(res, 200, { views: project.views, stats: stats() });
      }
      if (req.method === "POST" && match[2] === "click") {
        project.clicks = (project.clicks || 0) + 1; await persist(); return send(res, 200, { clicks: project.clicks, stats: stats() });
      }
      if (req.method === "GET" && match[2] === "comments") return send(res, 200, { comments: project.comments || [] });
      const actor = requireUser(req);
      if (req.method === "POST" && match[2] === "star") {
        if (project.stars.includes(actor.id)) project.stars = project.stars.filter(id => id !== actor.id); else project.stars.push(actor.id);
        await persist(); return send(res, 200, { project: safeProject(project, actor.id), stats: stats() });
      }
      if (req.method === "POST" && match[2] === "comments") {
        const input = await jsonBody(req); const text = String(input.text || "").trim().slice(0, 2000);
        if (text.length < 2) return send(res, 400, { error: "Şərh ən azı 2 simvol olmalıdır." });
        const comment = { id: randomBytes(12).toString("hex"), userId: actor.id, author: actor.name, text, createdAt: new Date().toISOString() };
        project.comments = project.comments || []; project.comments.push(comment); await persist();
        return send(res, 201, { comment, project: safeProject(project, actor.id), stats: stats() });
      }
    }
    if (req.method === "GET" && url.pathname.startsWith("/uploads/")) {
      const id = path.basename(url.pathname.slice("/uploads/".length));
      const meta = db.uploads.find(file => file.id === id) || db.projects.flatMap(project => [...(project.files || []), ...(project.cover ? [project.cover] : [])]).find(file => file.id === id);
      if (!meta) return send(res, 404, { error: "Fayl tapılmadı." });
      const bytes = await readFile(path.join(uploadRoot, id));
      const disposition = meta.type.startsWith("image/") ? "inline" : `attachment; filename*=UTF-8''${encodeURIComponent(meta.name)}`;
      res.writeHead(200, { "content-type": meta.type, "content-length": bytes.length, "content-disposition": disposition, "x-content-type-options": "nosniff" });
      return res.end(bytes);
    }
    return send(res, 404, { error: "API endpoint tapılmadı." });
  } catch (error) {
    return send(res, error.status || 500, { error: error.message || "Server xətası." });
  }
});
server.listen(port, "127.0.0.1", () => console.log(`Kuce API http://127.0.0.1:${port}`));
