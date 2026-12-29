import React, { FormEvent, useEffect, useMemo, useState } from "react";
import styles from "./_index.module.css";

type User = { id: string; name: string; username: string; email: string };
type Comment = { id: string; author: string; text: string; createdAt: string };
type Project = { id: string; creatorId?: string; title: string; maker: string; category: string; kind: string; status: string; description: string; emoji: string; color: string; tags: string[]; url: string; cover?: Uploaded | null; coverUrl?: string; createdAt?: string; files: Uploaded[]; stars: string[]; starCount: number; starred: boolean; views: number; clicks: number; comments: Comment[]; commentCount: number };
type Stats = { projectCount: number; userCount: number; totalViews: number; totalStars: number; totalClicks: number };
type Uploaded = { id: string; name: string; type: string; size: number };

const initialProjects: Project[] = [
 {id:"seed-shadow-city",title:"Kölgə şəhəri",maker:"Nox Studio",category:"Oyunlar",kind:"PC / Web",status:"Demo hazırdır",description:"Bakının gecə atmosferindən ilhamlanan hekayəvi indie oyun.",emoji:"🌃",color:"#5547a7",tags:["Indie","Story"],url:"",files:[],stars:[],starCount:0,starred:false,views:0,clicks:0,comments:[],commentCount:0},
 {id:"seed-promptlab",title:"PromptLab AZ",maker:"Rauf Məmmədov",category:"AI alətləri",kind:"Web tətbiqi",status:"İstifadəyə açıq",description:"Azərbaycan dilində prompt yaratmaq və saxlamaq üçün ağıllı iş masası.",emoji:"✳️",color:"#d6f45b",tags:["AI","Productivity"],url:"",files:[],stars:[],starCount:0,starred:false,views:0,clicks:0,comments:[],commentCount:0},
 {id:"seed-baku-drift",title:"Baku Drift",maker:"Pixel Garage",category:"Oyunlar",kind:"Mobil oyun",status:"Beta",description:"Şəhər küçələrində drift, avtomobil seçimi və lokal leaderboard.",emoji:"🏎️",color:"#e85b3d",tags:["Racing","Mobile"],url:"",files:[],stars:[],starCount:0,starred:false,views:0,clicks:0,comments:[],commentCount:0},
 {id:"seed-speech",title:"Səsdən mətnə",maker:"SözLab",category:"AI alətləri",kind:"Web tətbiqi",status:"İstifadəyə açıq",description:"Azərbaycan dilində səs yazılarını sürətli mətnə çevirən alət.",emoji:"🎙️",color:"#4c9e9b",tags:["AI","Utility"],url:"",files:[],stars:[],starCount:0,starred:false,views:0,clicks:0,comments:[],commentCount:0},
 {id:"seed-mini-planet",title:"Mini Planet",maker:"Lalə Creative",category:"Kreativ",kind:"Digital experience",status:"Yeni buraxılış",description:"Uşaqlar üçün interaktiv rəngləmə və kiçik animasiya dünyası.",emoji:"🪐",color:"#e4a2ce",tags:["Creative","Kids"],url:"",files:[],stars:[],starCount:0,starred:false,views:0,clicks:0,comments:[],commentCount:0},
 {id:"seed-qonaq",title:"Qonaq.im",maker:"Alik Studio",category:"Tətbiqlər",kind:"SaaS",status:"Test mərhələsi",description:"Kiçik hotellər üçün sadə rezervasiya və qonaq idarəetmə sistemi.",emoji:"🏨",color:"#6e9fe3",tags:["Hospitality","SaaS"],url:"",files:[],stars:[],starCount:0,starred:false,views:0,clicks:0,comments:[],commentCount:0}
];
const emptyStats: Stats = { projectCount: 0, userCount: 0, totalViews: 0, totalStars: 0, totalClicks: 0 };
const categories = ["Hamısı", "Oyunlar", "Tətbiqlər", "AI alətləri", "Kreativ"];
const tokenKey = "kuce-session";
const starIconUrl = "https://img.icons8.com/?size=100&id=zX00FT5x6S7M&format=png&color=c8ff43";
const demoCovers: Record<string, string> = {
 "seed-shadow-city": "https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=1000&q=85",
 "seed-promptlab": "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1000&q=85",
 "seed-baku-drift": "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1000&q=85",
 "seed-speech": "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=1000&q=85",
 "seed-mini-planet": "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&w=1000&q=85",
 "seed-qonaq": "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1000&q=85"
};
const coverSource = (project: Project) => project.cover ? `/uploads/${project.cover.id}` : project.coverUrl || demoCovers[project.id] || "";
const api = async (path: string, init: RequestInit = {}) => {
 const token = localStorage.getItem(tokenKey);
 const headers = new Headers(init.headers || {});
 if (token) headers.set("Authorization", `Bearer ${token}`);
 if (init.body && typeof init.body === "string") headers.set("Content-Type", "application/json");
 const response = await fetch(path, { ...init, headers });
 const payload = await response.json().catch(() => ({}));
 if (!response.ok) throw new Error(payload.error || "Sorğu alınmadı.");
 return payload;
};
const sortAttention = (items: Project[]) => [...items].sort((a, b) => ((b.starCount || b.stars?.length || 0) * 5 + (b.views || 0) + (b.clicks || 0) * 3) - ((a.starCount || a.stars?.length || 0) * 5 + (a.views || 0) + (a.clicks || 0) * 3));

export default function Home() {
 const [projects, setProjects] = useState(initialProjects);
 const [stats, setStats] = useState<Stats>({ ...emptyStats, projectCount: initialProjects.length });
 const [user, setUser] = useState<User | null>(null);
 const [category, setCategory] = useState("Hamısı"); const [query, setQuery] = useState(""); const [sideTool, setSideTool] = useState("discover");
 const [selected, setSelected] = useState<Project | null>(null);
 const [submitOpen, setSubmitOpen] = useState(false); const [authOpen, setAuthOpen] = useState(false);
 const [settingsOpen, setSettingsOpen] = useState(false); const [accountProjects, setAccountProjects] = useState<Project[]>([]); const [accountStats, setAccountStats] = useState({ projectCount: 0, views: 0, clicks: 0, stars: 0, comments: 0 });
 const [authMode, setAuthMode] = useState<"login" | "register">("register");
 const [authError, setAuthError] = useState(""); const [formError, setFormError] = useState(""); const [settingsError, setSettingsError] = useState(""); const [notice, setNotice] = useState("");
 const [commentText, setCommentText] = useState(""); const [uploaded, setUploaded] = useState<Uploaded[]>([]); const [cover, setCover] = useState<Uploaded | null>(null);
 const [busy, setBusy] = useState(false);

 useEffect(() => {
  const refresh = () => api("/api/bootstrap").then(data => { setProjects(sortAttention(data.projects)); setStats(data.stats); setUser(data.user); }).catch(() => {});
  refresh(); const interval = window.setInterval(refresh, 30000);
  return () => window.clearInterval(interval);
 }, []);
 const featured = sortAttention(projects)[0];
 const filtered = useMemo(() => {
  let items = projects.filter(p => (category === "Hamısı" || p.category === category) && (`${p.title} ${p.maker} ${p.description} ${p.tags.join(" ")}`).toLowerCase().includes(query.toLowerCase()));
  if (sideTool === "starred") items = items.filter(project => project.starred);
  if (sideTool === "popular") items = sortAttention(items);
  if (sideTool === "new") items = [...items].sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  return items;
 }, [projects, category, query, sideTool]);
 const requireLogin = () => { setAuthMode("login"); setAuthError(""); setAuthOpen(true); };
 const updateProject = (next: Project) => { setProjects(previous => sortAttention(previous.map(item => item.id === next.id ? next : item))); setSelected(next); };

 async function handleAuth(event: FormEvent<HTMLFormElement>) {
  event.preventDefault(); setBusy(true); setAuthError("");
  const data = new FormData(event.currentTarget);
  try {
   const result = await api(`/api/${authMode === "register" ? "register" : "login"}`, { method: "POST", body: JSON.stringify({ name: data.get("name"), username: data.get("username"), email: data.get("email"), password: data.get("password") }) });
   localStorage.setItem(tokenKey, result.token); setUser(result.user); setAuthOpen(false); setNotice(`Salam, ${result.user.name}!`); api("/api/bootstrap").then(next => { setProjects(sortAttention(next.projects)); setStats(next.stats); });
  } catch (error) { setAuthError(error instanceof Error ? error.message : "Giriş alınmadı."); }
  finally { setBusy(false); }
 }
 async function logout() {
  try { await api("/api/logout", { method: "POST" }); } catch {}
  localStorage.removeItem(tokenKey); setUser(null); api("/api/bootstrap").then(data => { setProjects(sortAttention(data.projects)); setStats(data.stats); });
 }
 async function openSettings() {
  if (!user) { requireLogin(); return; }
  setSettingsError(""); setSettingsOpen(true);
  try { const result = await api("/api/account/projects"); setAccountProjects(result.projects); setAccountStats(result.stats); }
  catch (error) { setSettingsError(error instanceof Error ? error.message : "Hesab məlumatları yüklənmədi."); }
 }
 async function saveAccount(event: FormEvent<HTMLFormElement>) {
  event.preventDefault(); const form = event.currentTarget; setBusy(true); setSettingsError(""); const data = new FormData(form);
  try {
   const result = await api("/api/account", { method: "PATCH", body: JSON.stringify({ name: data.get("name"), username: data.get("username"), email: data.get("email"), currentPassword: data.get("currentPassword"), newPassword: data.get("newPassword") }) });
   setUser(result.user); setNotice("Hesab məlumatları yeniləndi."); form.reset();
   for (const [field, value] of [["name", result.user.name], ["username", result.user.username], ["email", result.user.email]] as const) {
    const input = form.querySelector<HTMLInputElement>(`[name="${field}"]`); if (input) input.value = value;
   }
   const next = await api("/api/account/projects"); setAccountProjects(next.projects); setAccountStats(next.stats); api("/api/bootstrap").then(data => { setProjects(sortAttention(data.projects)); setStats(data.stats); });
  } catch (error) { setSettingsError(error instanceof Error ? error.message : "Hesab məlumatları yenilənmədi."); }
  finally { setBusy(false); }
 }
 async function deleteProject(project: Project) {
  if (!window.confirm(`“${project.title}” layihəsini silmək istəyirsən? Bu əməliyyat geri qaytarılmır.`)) return;
  try {
   const result = await api(`/api/projects/${project.id}`, { method: "DELETE" });
   setProjects(previous => previous.filter(item => item.id !== project.id)); setAccountProjects(previous => previous.filter(item => item.id !== project.id)); setStats(result.stats);
   const own = await api("/api/account/projects"); setAccountStats(own.stats); if (selected?.id === project.id) setSelected(null); setNotice("Layihə silindi.");
  } catch (error) { setSettingsError(error instanceof Error ? error.message : "Layihə silinmədi."); }
 }
 async function openProject(project: Project) {
  setSelected(project); setCommentText("");
  const viewed = sessionStorage.getItem(`kuce-view-${project.id}`);
  if (!viewed) {
   sessionStorage.setItem(`kuce-view-${project.id}`, "1");
   try { const data = await api(`/api/projects/${project.id}/view`, { method: "POST" }); setStats(data.stats); setProjects(old => sortAttention(old.map(item => item.id === project.id ? { ...item, views: data.views } : item))); setSelected(old => old?.id === project.id ? { ...old, views: data.views } : old); } catch {}
  }
 }
 async function toggleStar(project: Project) {
  if (!user) { requireLogin(); return; }
  try { const result = await api(`/api/projects/${project.id}/star`, { method: "POST" }); updateProject(result.project); setStats(result.stats); }
  catch (error) { setNotice(error instanceof Error ? error.message : "Ulduz əlavə edilmədi."); }
 }
 async function trackClick(project: Project) {
  try { const data = await api(`/api/projects/${project.id}/click`, { method: "POST" }); setStats(data.stats); setProjects(old => sortAttention(old.map(item => item.id === project.id ? { ...item, clicks: data.clicks } : item))); }
  catch {}
 }
 async function addComment(event: FormEvent<HTMLFormElement>) {
  event.preventDefault(); if (!selected) return;
  try { const result = await api(`/api/projects/${selected.id}/comments`, { method: "POST", body: JSON.stringify({ text: commentText }) }); updateProject(result.project); setStats(result.stats); setCommentText(""); }
  catch (error) { setNotice(error instanceof Error ? error.message : "Şərh əlavə edilmədi."); }
 }
 async function uploadFiles(files: FileList | null) {
  if (!files?.length) return;
  if (!user) { requireLogin(); return; }
  if (uploaded.length + files.length > 12) { setFormError("Bir layihəyə ən çox 12 fayl əlavə etmək olar."); return; }
  setBusy(true); setFormError("");
  try {
   const additions: Uploaded[] = [];
   for (const file of Array.from(files)) {
    const result = await api("/api/upload", { method: "POST", headers: { "Content-Type": file.type || "application/octet-stream", "X-File-Name": encodeURIComponent(file.name) }, body: file });
    additions.push(result);
   }
   setUploaded(previous => [...previous, ...additions]);
  } catch (error) { setFormError(error instanceof Error ? error.message : "Fayl yüklənmədi."); }
  finally { setBusy(false); }
 }
 async function uploadCover(file: File | undefined) {
  if (!file) return;
  if (!user) { requireLogin(); return; }
  if (!file.type.startsWith("image/")) { setFormError("Layihə şəkli üçün şəkil faylı seç."); return; }
  setBusy(true); setFormError("");
  try { const result = await api("/api/upload", { method: "POST", headers: { "Content-Type": file.type, "X-File-Name": encodeURIComponent(file.name) }, body: file }); setCover(result); }
  catch (error) { setFormError(error instanceof Error ? error.message : "Şəkil yüklənmədi."); }
  finally { setBusy(false); }
 }
 async function submitProject(event: FormEvent<HTMLFormElement>) {
  event.preventDefault(); if (!user) { requireLogin(); return; }
  setBusy(true); setFormError(""); const data = new FormData(event.currentTarget);
  try {
   const result = await api("/api/projects", { method: "POST", body: JSON.stringify({ title: data.get("title"), description: data.get("description"), category: data.get("category"), kind: data.get("kind"), url: data.get("url"), files: uploaded, coverFileId: cover?.id }) });
   setProjects(previous => sortAttention([result.project, ...previous])); setStats(result.stats); setSubmitOpen(false); setUploaded([]); setCover(null); setNotice("Layihə əlavə olundu.");
  } catch (error) { setFormError(error instanceof Error ? error.message : "Layihə saxlanmadı."); }
  finally { setBusy(false); }
 }

 return <main className={styles.page}>
  <header className={styles.nav}><a className={styles.brand} href="#top"><span className={styles.brandMark}>✳</span> bazar<span className={styles.brandDot}>.</span><small>AZ</small></a><nav><a href="#discover">Kəşf et</a><a href="#how">Necə işləyir?</a></nav><div className={styles.navActions}>{user ? <><button className={styles.profileTrigger} onClick={openSettings} aria-label={`@${user.username} profil parametrlərini aç`}><b>{user.name}</b><small>@{user.username}</small></button><button className={styles.accountBtn} onClick={logout}>Çıxış</button></> : <button className={styles.accountBtn} onClick={requireLogin}>Daxil ol</button>}<button className={styles.submitBtn} onClick={() => { if (!user) { requireLogin(); return; } setFormError(""); setSubmitOpen(true); }}><span className={styles.submitLabel}>Layihəni paylaş</span><span>↗</span></button></div></header>
  <aside className={styles.mobileNotice}>Bəzi layihələr mobil cihazlarda düzgün işləməyə bilər. Uyğunluğu layihənin öz səhifəsində yoxla.</aside>
  {notice && <button className={styles.notice} onClick={() => setNotice("")}>{notice} <span>×</span></button>}
  <section className={styles.hero} id="top"><div className={styles.heroCopy}><div className={styles.eyebrow}><span className={styles.liveDot}/> AZƏRBAYCANIN RƏQƏMSAL BAZARI</div><h1>Yaradılan hər şey<br/>burada <em>kəşf olunur.</em></h1><p>AI ilə hazırlanan oyunlar, tətbiqlər və virtual məhsullar. Yerli yaradıcıların işlərini kəşf et, sına və dəstəklə.</p><div className={styles.heroActions}><a href="#discover" className={styles.primaryCta}>Məhsulları kəşf et <span>↓</span></a><button className={styles.textCta} onClick={() => { if (!user) { requireLogin(); return; } setSubmitOpen(true); }}>Öz layihəni təqdim et ↗</button></div><div className={styles.stats}><div><b>{stats.projectCount}</b><small>Layihə</small></div><div><b>{stats.userCount}</b><small>Yaradıcı</small></div><div><b>{stats.totalViews}</b><small>Baxış</small></div><div><b>{stats.totalClicks}</b><small>Keçid</small></div><div><b>{stats.totalStars}</b><small>Ulduz</small></div></div></div><div className={styles.heroVisual}><div className={styles.orbit}/><div className={styles.heroSticker}><span>MADE IN AZ</span><b>✳</b><small>CREATIVITY<br/>UNLOCKED</small></div>{featured && <div className={styles.heroTile} key={featured.id}><div className={styles.tileTop}><span>ƏN ÇOX MARAQ / {featured.starCount} ★</span><span>↗</span></div><div className={styles.tileArt} style={{ background: coverSource(featured) ? "#1b201b" : `linear-gradient(140deg, ${featured.color}, #222)` }}>{coverSource(featured) ? <img className={styles.coverImage} src={coverSource(featured)} alt={`${featured.title} layihə şəkli`} /> : featured.emoji}</div><h3>{featured.title}</h3><p>{featured.description}</p><div className={styles.tileBottom}><span>{featured.maker.toUpperCase()}</span><span className={styles.demo}>{featured.views} BAXIŞ</span></div></div>}<div className={styles.floatingTag}>✦ İcmanın seçimi<br/><b>canlı yenilənir</b></div></div></section>
  <section className={styles.discovery} id="discover"><div className={styles.sectionHead}><div><div className={styles.eyebrow}>BAZARI GƏZ</div><h2>İdeyadan məhsula.</h2></div><span className={styles.count}>{filtered.length.toString().padStart(2,"0")} LAYİHƏ</span></div><div className={styles.discoverLayout}><aside className={styles.sidePanel}><div className={styles.sideBrand}><span>✳</span><div><b>KÜÇƏ / TOOLS</b><small>İCMANIN PANELİ</small></div></div><div className={styles.sideDivider}/><small className={styles.sideLabel}>KƏŞF REJİMİ</small><button className={sideTool === "discover" ? styles.sideActive : styles.sideItem} aria-label="Kəşf et" title="Kəşf et" onClick={() => { setSideTool("discover"); setCategory("Hamısı"); }}>⌕ <span>Kəşf et</span><b>01</b></button><button className={sideTool === "popular" ? styles.sideActive : styles.sideItem} aria-label="Populyar" title="Populyar" onClick={() => setSideTool("popular")}>↗ <span>Populyar</span><b>02</b></button><button className={sideTool === "new" ? styles.sideActive : styles.sideItem} aria-label="Yenilər" title="Yenilər" onClick={() => setSideTool("new")}>◷ <span>Yenilər</span><b>03</b></button><button className={sideTool === "starred" ? styles.sideActive : styles.sideItem} aria-label="Ulduzlananlar" title="Ulduzlananlar" onClick={() => { if (!user) { requireLogin(); return; } setSideTool("starred"); }}>★ <span>Ulduzlananlar</span><b>04</b></button><div className={styles.sideDivider}/><div className={styles.sideSignal}><i/><span>CANLI BAZAR</span></div><button className={styles.sideSubmit} aria-label="Layihə əlavə et" title="Layihə əlavə et" onClick={() => { if (!user) { requireLogin(); return; } setFormError(""); setSubmitOpen(true); }}>＋ <span>Layihə əlavə et</span></button><small className={styles.sideFoot}>BAZAR.AZ · 2026</small></aside><div className={styles.discoverMain}><div className={styles.filters}><div className={styles.tabs}>{categories.map(c => <button key={c} className={category===c?styles.activeTab:""} onClick={() => setCategory(c)}>{c}</button>)}</div><label className={styles.search}><span>⌕</span><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Layihə və ya yaradıcı axtar..."/><kbd>⌘ K</kbd></label></div><div className={styles.grid}>{filtered.map(p => <article className={styles.product} key={p.id}><button className={`${styles.save} ${p.starred ? styles.starred : ""}`} aria-label={p.starred?`Ulduzu götür, ${p.starCount} ulduz`:`Ulduz ver, ${p.starCount} ulduz`} title={`${p.starCount} ulduz`} onClick={() => toggleStar(p)}><img className={styles.starIcon} src={starIconUrl} alt=""/><span>{p.starCount || 0}</span></button><button className={styles.art} style={{background:p.color}} onClick={() => openProject(p)}>{coverSource(p) ? <img className={styles.coverImage} src={coverSource(p)} alt={`${p.title} layihə şəkli`} /> : <span className={styles.artEmoji}>{p.emoji}</span>}<span className={styles.artLabel}>{p.kind.toUpperCase()}</span><span className={styles.artNumber}>0{filtered.indexOf(p)+1}</span></button><div className={styles.productInfo}><div className={styles.productMeta}><span>{p.category}</span><span className={styles.status}><i/> {p.status}</span></div><h3>{p.title}</h3><p>{p.description}</p><div className={styles.productFoot}><div><small>{p.maker}</small><b><img className={styles.starSmall} src={starIconUrl} alt=""/> {p.starCount || 0} <span>·</span> ◉ {p.views || 0} <span>·</span> ↗ {p.clicks || 0}</b></div><button onClick={() => openProject(p)}>Bax ↗</button></div></div></article>)}</div>{filtered.length===0&&<div className={styles.empty}>Bu axtarışa uyğun layihə tapılmadı. Başqa söz yoxla.</div>}</div></div></section>
  <section className={styles.creator} id="how"><div className={styles.creatorIcon}>↗</div><div><div className={styles.eyebrow}>SƏN DƏ YARADIRSAN?</div><h2>Layihən artıq hazırdır.<br/><em>İndi onu göstər.</em></h2><p>Layihənin səhifə linkini əlavə et, istənilən formatda fayllarını yüklə və ilk istifadəçilərini burada tap.</p></div><button onClick={() => { if (!user) { requireLogin(); return; } setSubmitOpen(true); }}>Layihəni təqdim et <span>↗</span></button></section>
  <footer className={styles.footer}><a className={styles.brand} href="#top"><span className={styles.brandMark}>✳</span> bazar<span className={styles.brandDot}>.</span><small>AZ</small></a><span>Yerli yaradıcılıq. Rəqəmsal gələcək.</span><span>© 2026 BAZAR.AZ <b>PROTOTİP V2</b></span></footer>
  {selected && <div className={styles.overlay} onClick={() => setSelected(null)}><div className={styles.modal} onClick={e => e.stopPropagation()}><button className={styles.close} onClick={() => setSelected(null)}>×</button><div className={styles.modalArt} style={{background:selected.color}}>{coverSource(selected) ? <img className={styles.coverImage} src={coverSource(selected)} alt={`${selected.title} layihə şəkli`} /> : selected.emoji}</div><div className={styles.eyebrow}>{selected.category} / {selected.kind}</div><h2>{selected.title}</h2><p>{selected.description}</p><div className={styles.modalDetails}><span>Yaradıcı <b>{selected.maker}</b></span><span>Baxış <b>{selected.views || 0}</b></span><span>Keçid <b>{selected.clicks || 0}</b></span><span>Ulduz <b><img className={styles.starSmall} src={starIconUrl} alt=""/> {selected.starCount || 0}</b></span></div>{selected.url && <a className={styles.primaryCta} href={selected.url} target="_blank" rel="noreferrer" onClick={() => trackClick(selected)}>Layihəni aç ↗</a>}{(selected.files || []).map(file => <a className={styles.fileLink} key={file.id} href={`/uploads/${file.id}`} onClick={() => trackClick(selected)}>Faylı endir: {file.name}</a>)}<section className={styles.comments}><h3>Şərhlər <small>{selected.commentCount || selected.comments?.length || 0}</small></h3>{user ? <form onSubmit={addComment}><textarea value={commentText} onChange={e => setCommentText(e.target.value)} minLength={2} maxLength={2000} placeholder="Fikirlərini yaz..." required/><button className={styles.primaryCta}>Şərh əlavə et</button></form> : <button className={styles.accountBtn} onClick={requireLogin}>Şərh yazmaq üçün daxil ol</button>}<div className={styles.commentList}>{(selected.comments || []).slice().reverse().map(comment => <article key={comment.id}><b>{comment.author}</b><p>{comment.text}</p><small>{new Date(comment.createdAt).toLocaleDateString("az-AZ")}</small></article>)}</div></section></div></div>}
  {settingsOpen && user && <div className={styles.overlay} onClick={() => setSettingsOpen(false)}><div className={`${styles.modal} ${styles.settingsModal}`} onClick={e => e.stopPropagation()}><button className={styles.close} onClick={() => setSettingsOpen(false)}>×</button><div className={styles.eyebrow}>HESABIN</div><h2>Parametrlər.</h2><form className={styles.submitForm} onSubmit={saveAccount}><label>Ad və soyad<input name="name" defaultValue={user.name} minLength={3} maxLength={70} required/></label><label>Username <small>(unikal, 3–24 simvol)</small><input name="username" defaultValue={user.username} pattern="[A-Za-z0-9_]{3,24}" minLength={3} maxLength={24} required/></label><label>E-poçt<input name="email" type="email" defaultValue={user.email} required/></label><label>Cari parol<input name="currentPassword" type="password" autoComplete="current-password" required placeholder="Dəyişikliyi təsdiqlə"/></label><label>Yeni parol <small>(dəyişmirsə boş saxla)</small><input name="newPassword" type="password" minLength={10} maxLength={200} autoComplete="new-password" placeholder="Ən azı 10 simvol"/></label>{settingsError && <p className={styles.formError}>{settingsError}</p>}<button className={styles.primaryCta} disabled={busy}>{busy ? "Saxlanır..." : "Hesabı yenilə"}</button></form><section className={styles.accountProjects}><h3>Layihələrim <small>{accountStats.projectCount}</small></h3><div className={styles.ownerStats}><span>{accountStats.views} baxış</span><span>{accountStats.clicks} keçid</span><span>{accountStats.stars} ulduz</span><span>{accountStats.comments} şərh</span></div>{accountProjects.length ? accountProjects.map(project => <article className={styles.settingsProject} key={project.id}><div className={styles.settingsProjectCover}>{project.cover ? <img src={`/uploads/${project.cover.id}`} alt=""/> : project.emoji}</div><div className={styles.settingsProjectInfo}><b>{project.title}</b><small>{project.category} · {project.status}</small><small>◉ {project.views} · ↗ {project.clicks} · <img className={styles.starSmall} src={starIconUrl} alt=""/> {project.starCount} · ☰ {project.commentCount}</small></div><button className={styles.deleteBtn} onClick={() => deleteProject(project)}>Sil</button></article>) : <p className={styles.settingsEmpty}>Hələ layihə əlavə etməmisən.</p>}</section></div></div>}
  {authOpen && <div className={styles.overlay} onClick={() => setAuthOpen(false)}><div className={styles.modal} onClick={e => e.stopPropagation()}><button className={styles.close} onClick={() => setAuthOpen(false)}>×</button><div className={styles.eyebrow}>KUCE İCMASI</div><h2>{authMode === "register" ? "Hesabını yarat." : "Xoş gəldin."}</h2><p>Layihə əlavə etmək, ulduz vermək və şərh yazmaq üçün hesabına daxil ol.</p><div className={styles.authSwitch}><button className={authMode === "register" ? styles.activeTab : ""} onClick={() => { setAuthMode("register"); setAuthError(""); }}>Qeydiyyat</button><button className={authMode === "login" ? styles.activeTab : ""} onClick={() => { setAuthMode("login"); setAuthError(""); }}>Daxil ol</button></div><form className={styles.submitForm} onSubmit={handleAuth}>{authMode === "register" && <><label>Ad və soyad<input name="name" minLength={3} maxLength={70} autoComplete="name" required placeholder="Məsələn, Orxan Məmmədov"/></label><label>Username <small>(unikal, 3–24 simvol; latın hərfi, rəqəm və _)</small><input name="username" pattern="[A-Za-z0-9_]{3,24}" minLength={3} maxLength={24} autoComplete="username" required placeholder="orxan_dev"/></label></>}<label>E-poçt<input name="email" type="email" autoComplete="email" required placeholder="sen@example.com"/></label><label>Parol<input name="password" type="password" minLength={10} maxLength={200} autoComplete={authMode === "register" ? "new-password" : "current-password"} required placeholder="Ən azı 10 simvol"/></label>{authError && <p className={styles.formError}>{authError}</p>}<button className={styles.primaryCta} disabled={busy}>{busy ? "Gözlə..." : authMode === "register" ? "Hesab yarat" : "Daxil ol"}</button></form></div></div>}
  {submitOpen && <div className={styles.overlay} onClick={() => setSubmitOpen(false)}><div className={styles.modal} onClick={e => e.stopPropagation()}><button className={styles.close} onClick={() => setSubmitOpen(false)}>×</button><div className={styles.eyebrow}>YARADICILAR ÜÇÜN</div><h2>Layihəni bazara çıxar.</h2><p>Linki əlavə et və təqdimat fayllarını yüklə.</p><form className={styles.submitForm} onSubmit={submitProject}><label>Layihənin adı<input name="title" required minLength={2} maxLength={100} placeholder="Məhsulun adı"/></label><label>Layihə linki <small>(istəyə bağlı)</small><input name="url" type="url" placeholder="https://..."/></label><label>Kateqoriya<select name="category" defaultValue="Oyunlar"><option>Oyunlar</option><option>Tətbiqlər</option><option>AI alətləri</option><option>Kreativ</option></select></label><label>Platforma / növ<input name="kind" maxLength={80} placeholder="Web, Windows, Android, iOS..."/></label><label>Qısa təsvir<textarea name="description" required minLength={15} maxLength={1200} placeholder="Layihən nə edir?"/></label><label>Layihənin profil şəkli <small>(cover)</small><input type="file" accept="image/*" onChange={e => uploadCover(e.target.files?.[0])}/></label>{cover && <div className={styles.coverPreview}><img src={`/uploads/${cover.id}`} alt="Seçilmiş layihə şəkli"/><span>{cover.name}</span><button type="button" onClick={() => setCover(null)}>Götür</button></div>}<label>Layihə faylları <small>(istənilən format, hər fayl maksimum 100 MB)</small><input type="file" multiple onChange={e => uploadFiles(e.target.files)}/></label>{uploaded.length > 0 && <div className={styles.uploadList}>{uploaded.map(file => <span key={file.id}>{file.name} · {(file.size / 1024 / 1024).toFixed(1)} MB</span>)}</div>}{formError && <p className={styles.formError}>{formError}</p>}<button className={styles.primaryCta} disabled={busy}>{busy ? "Yüklənir..." : "Layihəni əlavə et ↗"}</button></form></div></div>}
 </main>;
}
