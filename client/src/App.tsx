import { useState, useEffect } from "react";
import { Users, User, MapPin, Clock, Coins, Plus, Edit3, Trash2, Share2, ExternalLink, LogOut, Globe, MessageCircle, X, Mail, Lock, Briefcase, CheckCircle, Copy, Send, Search, Calendar, RotateCcw, ClipboardList, AlertTriangle, Image, Settings, Shield, Eye, EyeOff, Heart, Bell, Menu } from "lucide-react";

const API = process.env.REACT_APP_API_URL || "https://oprosv7-api.vercel.app";

const FL: any = { online: "Онлайн", offline: "Офлайн", halltest: "Холл-тест", survey: "Опрос-анкета" };
const CL: any = { moscow: "Москва", spb: "Питер", other: "Другие города" };
const GL: any = { all: "Все", male: "Мужчины", female: "Женщины" };

export default function App() {
  const [cu, setC] = useState<any>(() => {
    const saved = localStorage.getItem("user");
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem("token"));
  const [sv, setSv] = useState<any[]>([]);
  const [sl, setSl] = useState<number | null>(null);
  const [rd, setRd] = useState<Set<number>>(new Set());
  const [f, setF] = useState({ f: [] as string[], g: [] as string[], c: [] as string[], b: false, s: "" });
  const [m, setM] = useState<string | null>(null);
  const [ed, setEd] = useState<any>(null);
  const [tt, setTt] = useState<string | null>(null);
  const [ct, setCt] = useState("");
  const [rf, setRf] = useState({ fn: "", ln: "", em: "", pw: "", ro: "respondent" });
  const [agree, setAgree] = useState(false);
  const [lf, setLf] = useState({ em: "", pw: "" });
  const [cf, setCf] = useState({ t: "", f: "online", g: "all", c: "other", b: false, r: "", d: "", a: "", age: "", ds: "" });
  const [fe, setFe] = useState("");
  
  // New states
  const [visibleCount, setVisibleCount] = useState(10);
  const [profileData, setProfileData] = useState<any>(null);
  const [userComments, setUserComments] = useState<any[]>([]);
  const [userSurveys, setUserSurveys] = useState<any[]>([]);
  const [editProfile, setEditProfile] = useState(false);
  const [pf, setPf] = useState({ fn: "", ln: "" });
  const [editingComment, setEditingComment] = useState<any>(null);
  const [reportForm, setReportForm] = useState({ targetType: "", targetId: 0, subject: "", message: "", image: null as File | null });
  const [adminData, setAdminData] = useState<any>(null);
  const [adminSurveys, setAdminSurveys] = useState<any[]>([]);
  const [adminUsers, setAdminUsers] = useState<any[]>([]);
  const [adminTab, setAdminTab] = useState("reports");
  const [showPw, setShowPw] = useState(false);
  const [showRegPw, setShowRegPw] = useState(false);
  const [replyTo, setReplyTo] = useState<{ id: number; au: string } | null>(null);
  const [favorites, setFavorites] = useState<Set<number>>(new Set());
  const [favSurveys, setFavSurveys] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotifs, setShowNotifs] = useState(false);
  const [loading, setLoading] = useState(false);
  const [mobileFilters, setMobileFilters] = useState(false);

  const S = sv.find(s => s.id === sl);
  const IR = cu?.ro === "recruiter";
  const isAdmin = cu?.em === "Partofyou12@yandex.ru";
  const CE = (s: any) => IR && s.ai === cu?.id;

  // Fetch surveys
  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (f.f.length) params.set("format", f.f.join(","));
    if (f.g.length) params.set("gender", f.g[0]);
    if (f.c.length) params.set("city", f.c.join(","));
    if (f.b) params.set("business", "true");
    if (f.s) params.set("search", f.s);
    fetch(`${API}/api/surveys?${params}`)
      .then(r => r.json())
      .then(setSv)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [f]);

  // Open survey from URL on load (?survey=ID)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sid = params.get("survey");
    if (sid) setSl(parseInt(sid, 10));
  }, []);

  // Fetch favorites and notifications when logged in
  useEffect(() => {
    if (!token) return;
    fetch(`${API}/api/favorites`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data)) {
          setFavSurveys(data);
          setFavorites(new Set(data.map((s: any) => s.id)));
        }
      })
      .catch(console.error);
    fetch(`${API}/api/notifications`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(data => { if (Array.isArray(data)) setNotifications(data); })
      .catch(console.error);
  }, [token]);

  // Fetch full survey when selected
  useEffect(() => {
    if (!sl) return;
    fetch(`${API}/api/surveys/${sl}`)
      .then(r => r.json())
      .then(data => {
        if (data && data.id) setSv(prev => prev.map(s => s.id === sl ? data : s));
      })
      .catch(console.error);
  }, [sl]);

  const T = (msg: string) => { setTt(msg); setTimeout(() => setTt(null), 3000); };
  const SL = (id: number) => { setSl(id); setRd(p => { const n = new Set(p); n.add(id); return n; }); };

  const DS = async (id: number) => {
    await fetch(`${API}/api/surveys/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` }
    });
    setSv(p => p.filter(s => s.id !== id));
    if (sl === id) setSl(null);
    T("Опрос удалён");
  };

  const ES = (s: any) => {
    setEd(s);
    setCf({ t: s.t, f: s.f, g: s.g, c: s.c, b: s.b, r: s.r, d: s.d, a: s.a || "", age: s.age || "", ds: s.ds });
    setM("create");
  };

  const SV = async () => {
    if (!cf.t || !cf.ds || !cf.r || !cf.age || !cf.g) { T("Заполните все обязательные поля"); return; }
    const url = ed ? `${API}/api/surveys/${ed.id}` : `${API}/api/surveys`;
    const method = ed ? "PUT" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(cf)
    });
    if (res.ok) {
      T(ed ? "Опрос обновлён" : "Опрос создан!");
      setM(null); setEd(null);
      const data = await fetch(`${API}/api/surveys`).then(r => r.json());
      setSv(data);
    }
  };

  const RG = async () => {
    if (!rf.fn || !rf.em || !rf.pw) { T("Заполните поля"); return; }
    const res = await fetch(`${API}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ firstName: rf.fn, lastName: rf.ln, email: rf.em, password: rf.pw, role: rf.ro })
    });
    const data = await res.json();
    if (data.token) {
      setC({ id: data.user.id, fn: data.user.firstName, ln: data.user.lastName, em: data.user.email, ro: data.user.role });
      setToken(data.token);
      localStorage.setItem("user", JSON.stringify({ id: data.user.id, fn: data.user.firstName, ln: data.user.lastName, em: data.user.email, ro: data.user.role }));
      localStorage.setItem("token", data.token);
      setM(null);
      T("Добро пожаловать, " + rf.fn + "!");
    } else {
      T(data.error || "Ошибка");
    }
  };

  const LG = async () => {
    if (!lf.em || !lf.pw) { T("Заполните поля"); return; }
    const res = await fetch(`${API}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: lf.em, password: lf.pw })
    });
    const data = await res.json();
    if (data.token) {
      setC({ id: data.user.id, fn: data.user.firstName, ln: data.user.lastName, em: data.user.email, ro: data.user.role });
      setToken(data.token);
      localStorage.setItem("user", JSON.stringify({ id: data.user.id, fn: data.user.firstName, ln: data.user.lastName, em: data.user.email, ro: data.user.role }));
      localStorage.setItem("token", data.token);
      setM(null);
      T("С возвращением!");
    } else {
      T(data.error || "Ошибка");
    }
  };

  const LO = () => {
    setC(null); setToken(null); setM(null);
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    setFavorites(new Set());
    setFavSurveys([]);
    setNotifications([]);
    T("Вы вышли");
  };

  const AC = async () => {
    if (!ct.trim() || !sl) return;
    const res = await fetch(`${API}/api/surveys/${sl}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ text: ct, replyTo: replyTo?.id || null })
    });
    if (res.ok) {
      setCt("");
      setReplyTo(null);
      T(replyTo ? "Ответ отправлен" : "Комментарий добавлен");
      const data = await fetch(`${API}/api/surveys/${sl}`).then(r => r.json());
      setSv(prev => prev.map(s => s.id === sl ? data : s));
    }
  };

  const OT = (s: any) => window.open(`${window.location.origin}/?survey=${s.id}`, "_blank");
  const FG = () => { if (!fe) { T("Введите email"); return; } T("Письмо отправлено на " + fe); setM("login"); };
  const TF = (k: string, v: string) => setF(p => {
    const cur = p[k as keyof typeof p];
    if (k === 'b') return { ...p, b: !p.b };
    const arr = cur as string[];
    return { ...p, [k]: arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v] };
  });
  const RST = () => { setF({ f: [], g: [], c: [], b: false, s: "" }); T("Фильтры сброшены"); };
  const hasFilters = f.f.length > 0 || f.g.length > 0 || f.c.length > 0 || f.b || f.s;
  const BC = (f: string) => f === "online" ? "bo" : f === "offline" ? "bf" : f === "survey" ? "bs" : "bh";
  const BI = (f: string) => f === "online" ? <Globe size={11} /> : f === "offline" ? <MapPin size={11} /> : f === "survey" ? <ClipboardList size={11} /> : <Users size={11} />;

  // Profile functions
  const loadProfile = async () => {
    if (!token) return;
    const [statsRes, commentsRes, surveysRes] = await Promise.all([
      fetch(`${API}/api/profile/stats`, { headers: { Authorization: `Bearer ${token}` } }).then(r => r.json()),
      fetch(`${API}/api/profile/comments`, { headers: { Authorization: `Bearer ${token}` } }).then(r => r.json()),
      fetch(`${API}/api/profile/surveys`, { headers: { Authorization: `Bearer ${token}` } }).then(r => r.json())
    ]);
    setProfileData(statsRes);
    setUserComments(commentsRes);
    setUserSurveys(surveysRes);
    setPf({ fn: cu.fn, ln: cu.ln });
  };

  const updateProfile = async () => {
    if (!pf.fn || !pf.ln) { T("Заполните имя и фамилию"); return; }
    const res = await fetch(`${API}/api/profile`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ firstName: pf.fn, lastName: pf.ln })
    });
    if (res.ok) {
      const updated = { ...cu, fn: pf.fn, ln: pf.ln };
      setC(updated);
      localStorage.setItem("user", JSON.stringify(updated));
      setEditProfile(false);
      T("Профиль обновлён");
    }
  };

  const deleteComment = async (id: number) => {
    await fetch(`${API}/api/comments/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` }
    });
    setUserComments(p => p.filter(c => c.id !== id));
    T("Комментарий удалён");
  };

  const updateComment = async () => {
    if (!editingComment || !editingComment.text.trim()) return;
    await fetch(`${API}/api/comments/${editingComment.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ text: editingComment.text })
    });
    setEditingComment(null);
    if (token) loadProfile();
    if (sl) {
      const data = await fetch(`${API}/api/surveys/${sl}`).then(r => r.json());
      setSv(prev => prev.map(s => s.id === sl ? data : s));
    }
    T("Комментарий обновлён");
  };

  // Report functions
  const openReport = (type: string, id: number) => {
    setReportForm({ targetType: type, targetId: id, subject: "", message: "", image: null });
    setM("report");
  };

  const submitReport = async () => {
    if (!reportForm.subject || !reportForm.message) { T("Заполните все поля"); return; }
    
    let imageUrl = null;
    if (reportForm.image) {
      const formData = new FormData();
      formData.append('image', reportForm.image);
      // TODO: Upload image to service
    }
    
    const res = await fetch(`${API}/api/reports`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        targetType: reportForm.targetType,
        targetId: reportForm.targetId,
        subject: reportForm.subject,
        message: reportForm.message,
        imageUrl
      })
    });
    if (res.ok) {
      T("Жалоба отправлена");
      setM(null);
    }
  };

  // Admin functions
  const loadAdmin = async () => {
    if (!isAdmin || !token) return;
    const reports = await fetch(`${API}/api/admin/reports`, {
      headers: { Authorization: `Bearer ${token}` }
    }).then(r => r.json());
    setAdminData(reports);
    const surveys = await fetch(`${API}/api/surveys`).then(r => r.json());
    setAdminSurveys(surveys);
    const users = await fetch(`${API}/api/admin/users`, {
      headers: { Authorization: `Bearer ${token}` }
    }).then(r => r.json());
    setAdminUsers(users);
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return "";
    const d = date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' });
    const t = date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    return `${d}, ${t}`;
  };

  const toggleFavorite = async (surveyId: number) => {
    if (!token) { T("Войдите, чтобы сохранять опросы"); setM("login"); return; }
    const res = await fetch(`${API}/api/favorites/${surveyId}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` }
    });
    if (res.ok) {
      const data = await res.json();
      setFavorites(prev => {
        const next = new Set(prev);
        if (data.favorited) next.add(surveyId); else next.delete(surveyId);
        return next;
      });
      T(data.favorited ? "Добавлено в избранное" : "Удалено из избранного");
    }
  };

  const markNotifRead = async (id: number) => {
    await fetch(`${API}/api/notifications/${id}/read`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}` }
    });
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
  };

  const markAllRead = async () => {
    await fetch(`${API}/api/notifications/read-all`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}` }
    });
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
  };

  return (
    <div className="app">
      <header className="hd">
        <div className="hl" onClick={() => { setSl(null); window.scrollTo({ top: 0, behavior: 'smooth' }); }} style={{ cursor: "pointer" }}>
          <img src="/logo.png" alt="Логотип" className="logo" />
          <span>Опросы для всей семьи</span>
        </div>
        <div className="ha">
          {cu && (
            <div style={{ position: "relative" }}>
              <button className="ib" style={{ position: "relative" }} onClick={() => setShowNotifs(p => !p)}>
                <Bell size={17} />
                {notifications.filter(n => !n.isRead).length > 0 && (
                  <span className="nb">{notifications.filter(n => !n.isRead).length}</span>
                )}
              </button>
              {showNotifs && (
                <div className="nd">
                  <div className="ndh">
                    <span>Уведомления</span>
                    {notifications.some(n => !n.isRead) && <button className="lnk" style={{ fontSize: 11 }} onClick={markAllRead}>Прочитать все</button>}
                  </div>
                  {notifications.length === 0 ? (
                    <div className="nde">Пока нет уведомлений</div>
                  ) : notifications.slice(0, 15).map(n => (
                    <div key={n.id} className={`ndi ${n.isRead ? "" : "unread"}`} onClick={() => { markNotifRead(n.id); setShowNotifs(false); SL(n.surveyId); }}>
                      <div className="ndt">{n.text}</div>
                      <div className="ndd">{formatDate(n.date)}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {cu ? (
            <div className="ub" onClick={() => { setM("profile"); loadProfile(); }}>
              <User size={15} /><span className="ubn">{cu.fn} {cu.ln}</span>
              {isAdmin ? <span className="ubr" style={{ background: "#E53935", color: "#fff" }}>Админ</span> : <span className={`ubr ${cu.ro === "recruiter" ? "" : "resp"}`}>{cu.ro === "recruiter" ? "Рекр." : "Респ."}</span>}
            </div>
          ) : (<><button className="btn bg2 bsm" onClick={() => setM("login")}>Войти</button><button className="btn bp bsm" onClick={() => setM("register")}>Регистрация</button></>)}
        </div>
      </header>

      <section className="hero" id="hero">
        <div className="hero-in">
          <div className="hero-text">
            <h1 className="hero-title">Участвуйте в опросах<br/>за вознаграждение</h1>
            <p className="hero-sub">Ваше мнение важно и ценно</p>
            <p className="hero-desc">Находите интересные опросы, делитесь опытом и получайте честное вознаграждение за своё время.</p>
            <div className="hero-btns">
              <button className="btn bp" onClick={() => document.getElementById('ms')?.scrollIntoView({ behavior: 'smooth' })}>Смотреть опросы</button>
              <button className="btn bs" onClick={() => setM("register")}>Присоединиться</button>
            </div>
            <div className="hero-feats">
              <span className="hero-feat"><CheckCircle size={14} /> Участие бесплатно</span>
              <span className="hero-feat"><CheckCircle size={14} /> Любой опыт</span>
              <span className="hero-feat"><CheckCircle size={14} /> Гарантированные выплаты</span>
            </div>
          </div>
          <div className="hero-image">
            <img src="/hero-illustration.png" alt="Опросы для всей семьи" />
          </div>
        </div>
      </section>

      <div id="ms" className="ms-wrap">
      <button className="mburger" onClick={() => setMobileFilters(p => !p)}><Menu size={18} /> Фильтры</button>
      <div className={`fb ${mobileFilters ? "open" : ""}`}>
        <button className={`fc ${f.f.length === 0 ? "on" : ""}`} onClick={() => setF(p => ({ ...p, f: [] }))}>Все</button>
        <button className={`fc ${f.f.includes("online") ? "on" : ""}`} onClick={() => TF("f", "online")}>Онлайн</button>
        <button className={`fc ${f.f.includes("offline") ? "on" : ""}`} onClick={() => TF("f", "offline")}>Офлайн</button>
        <button className={`fc ${f.f.includes("halltest") ? "on" : ""}`} onClick={() => TF("f", "halltest")}>Холл-тест</button>
        <button className={`fc ${f.f.includes("survey") ? "on" : ""}`} onClick={() => TF("f", "survey")}>Опрос-анкета</button>
        <span className="fd" />
        <button className={`fc ${f.g.length === 0 ? "on" : ""}`} onClick={() => setF(p => ({ ...p, g: [] }))}>Все</button>
        <button className={`fc ${f.g.includes("male") ? "on" : ""}`} onClick={() => TF("g", "male")}>Мужчины</button>
        <button className={`fc ${f.g.includes("female") ? "on" : ""}`} onClick={() => TF("g", "female")}>Женщины</button>
        <span className="fd" />
        <button className={`fc ${f.c.length === 0 ? "on" : ""}`} onClick={() => setF(p => ({ ...p, c: [] }))}>Города</button>
        <button className={`fc ${f.c.includes("moscow") ? "on" : ""}`} onClick={() => TF("c", "moscow")}>Москва</button>
        <button className={`fc ${f.c.includes("spb") ? "on" : ""}`} onClick={() => TF("c", "spb")}>Питер</button>
        <button className={`fc ${f.c.includes("other") ? "on" : ""}`} onClick={() => TF("c", "other")}>Другие города</button>
        <span className="fd" />
        <label className="fchk"><input type="checkbox" checked={f.b} onChange={e => setF(p => ({ ...p, b: e.target.checked }))} /><span className="fchkbox" /><Briefcase size={12} /> Бизнес</label>
        <span className="fd" />
        <div className="fsearch">
          <Search size={14} />
          <input type="text" placeholder="Поиск по названию..." value={f.s} onChange={e => setF(p => ({ ...p, s: e.target.value }))} />
        </div>
        {hasFilters && <button className="frst" onClick={RST}><RotateCcw size={12} /> Сбросить</button>}
      </div>
      <div className="fhint">Можно выбрать несколько условий сразу — покажем подходящие приглашения.</div>
      <div className="cb"><button className="cbtn" onClick={() => { if (!cu) { T("Войдите"); setM("login"); return; } if (!IR) { T("Только рекрутеры"); return; } setEd(null); setCf({ t: "", f: "online", g: "all", c: "other", b: false, r: "", d: "", a: "", age: "", ds: "" }); setM("create"); }}><Plus size={15} /> Создать опрос</button></div>
      <div className="ml">
        <div className="sl">
          {loading ? (
            <div className="skl">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="skc">
                  <div className="skl-line w70"></div>
                  <div className="skl-line w40"></div>
                  <div className="skl-line w90"></div>
                </div>
              ))}
            </div>
          ) : sv.length === 0 ? <div className="es"><Search size={40} /><p>Опросы не найдены</p></div> : sv.slice(0, visibleCount).map(s => (
            <div key={s.id} className={`sc ${rd.has(s.id) ? "rd" : ""} ${sl === s.id ? "sel" : ""} ${s.p ? "pinned" : ""}`} onClick={() => SL(s.id)}>
              <div className="sch"><div className="st">{s.t}</div><div className="sca">
                <button className={`ib ${favorites.has(s.id) ? "fav" : ""}`} onClick={e => { e.stopPropagation(); toggleFavorite(s.id); }}><Heart size={13} fill={favorites.has(s.id) ? "currentColor" : "none"} /></button>
                <button className="ib" onClick={e => { e.stopPropagation(); OT(s); }}><ExternalLink size={13} /></button>
                <button className="ib" onClick={e => { e.stopPropagation(); setSl(s.id); setM("share"); }}><Share2 size={13} /></button>
                <button className="ib" onClick={e => { e.stopPropagation(); openReport('survey', s.id); }}><AlertTriangle size={13} /></button>
                {CE(s) && <><button className="ib" onClick={e => { e.stopPropagation(); ES(s); }}><Edit3 size={13} /></button><button className="ib dg" onClick={e => { e.stopPropagation(); DS(s.id); }}><Trash2 size={13} /></button></>}
              </div></div>
              <div className="sm">
                <span className={`sb ${BC(s.f)}`}>{BI(s.f)} {FL[s.f]}</span><span className="sb bg">{GL[s.g]}</span><span className="sb bc"><MapPin size={9} /> {CL[s.c]}</span>
                {s.b && <span className="sb bb">Бизнес</span>}
                <span className="sb brw"><Coins size={10} /> {s.r}</span><span className="sb bt"><Clock size={9} /> {s.d}</span>
              </div>
              {s.a && <div className="sa"><MapPin size={11} /> {s.a}</div>}
              <div className="scf">
                <div className="sau"><User size={11} /> {s.an}{s.ar === "recruiter" && <span className="ubr" style={{ fontSize: 8, padding: "1px 5px" }}>Р</span>}{s.dt && <span className="sdate"><Calendar size={11} /> {formatDate(s.dt)}</span>}</div>
                <div style={{ display: "flex", alignItems: "center", gap: 3, fontSize: 11, color: "var(--mu)" }}>
                  <MessageCircle size={11} /> {Array.isArray(s.cm) ? s.cm.length : s.cm}
                </div>
              </div>
            </div>
          ))}
          {sv.length > visibleCount && (
            <button className="btn bs" style={{ width: "100%", marginTop: 12 }} onClick={() => setVisibleCount(p => p + 10)}>
              Загрузить ещё ({sv.length - visibleCount} опросов)
            </button>
          )}
        </div>
        <div className="sd">
          {S ? (<>
            <div className="dh"><div className="dtr"><div className="dt">{S.t}</div><div className="dpr"><Coins size={16} style={{ color: "var(--p)" }} /><span>{S.r}</span></div></div><div className="dm">
              <span className={`sb ${BC(S.f)}`}>{BI(S.f)} {FL[S.f]}</span><span className="sb bg">{GL[S.g]}</span><span className="sb bc"><MapPin size={9} /> {CL[S.c]}</span>
              {S.b && <span className="sb bb">Бизнес</span>}
            </div></div>
            <div className="dd">{S.ds}</div>
            <div className="dig">
              <div className="dii"><Clock size={18} /><div><div className="dil">Длительность</div><div className="div">{S.d}</div></div></div>
              <div className="dii"><Calendar size={18} /><div><div className="dil">Возраст</div><div className="div">{S.age}</div></div></div>
              {S.a && <div className="dii"><MapPin size={18} /><div><div className="dil">Адрес / Метро</div><div className="div">{S.a}</div></div></div>}
            </div>
            <div className="dau"><div className="pa" style={{ width: 36, height: 36, margin: 0 }}><User size={18} /></div><div className="dai"><div className="dan">{S.an}</div><div className="dar"><span>{S.ar === "recruiter" ? "Рекрутер" : "Респондент"}</span>{S.dt && <span className="sdate"><Calendar size={11} /> Опубликовано {formatDate(S.dt)}</span>}</div></div></div>
            <div className="da">
              <button className="btn bs" onClick={() => OT(S)}><ExternalLink size={15} /> Открыть в новой вкладке</button>
              <button className="btn bs" onClick={() => setM("share")}><Share2 size={15} /> Поделиться</button>
              <button className="btn bs" onClick={() => openReport('survey', S.id)}><AlertTriangle size={15} /> Пожаловаться</button>
              {CE(S) && <><button className="btn bs" onClick={() => ES(S)}><Edit3 size={15} /> Изменить</button><button className="btn bd2" onClick={() => DS(S.id)}><Trash2 size={15} /> Удалить</button></>}
            </div>
            <div className="cs">
              <div className="ct"><MessageCircle size={16} /> Комментарии ({Array.isArray(S.cm) ? S.cm.length : (typeof S.cm === 'number' ? S.cm : 0)})</div>
              {(!Array.isArray(S.cm) || S.cm.length === 0) ? (
                <p style={{ color: "var(--mu)", fontSize: 13, marginBottom: 12 }}>Пока нет комментариев.</p>
              ) : (
                S.cm.map((c: any) => (
                  <div key={c.id} className={`cm ${c.rt ? "cm-reply" : ""}`}>
                    <div className="cmh">
                      <span className="cma">{c.au}</span>
                      <span className="cmd">{formatDate(c.dt)}</span>
                      {cu && c.ui === cu.id && (
                        <>
                          <button className="ib" onClick={() => setEditingComment({ id: c.id, text: c.tx })}><Edit3 size={12} /></button>
                          <button className="ib dg" onClick={async () => { await fetch(`${API}/api/comments/${c.id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } }); T("Комментарий удалён"); const data = await fetch(`${API}/api/surveys/${sl}`).then(r => r.json()); setSv(prev => prev.map(s => s.id === sl ? data : s)); }}><Trash2 size={12} /></button>
                        </>
                      )}
                      <button className="ib" onClick={() => openReport('comment', c.id)}><AlertTriangle size={12} /></button>
                    </div>
                    {c.rta && <div className="cmrto">↩ ответ <b>{c.rta}</b></div>}
                    <div className="cmt">{c.tx}</div>
                    {cu && <button className="cmra" onClick={() => { setReplyTo({ id: c.id, au: c.au }); setCt(""); }}>Ответить</button>}
                  </div>
                ))
              )}
              {replyTo && (
                <div className="cmrp">
                  <span>Ответ: <b>{replyTo.au}</b></span>
                  <button className="ib" onClick={() => setReplyTo(null)}><X size={12} /></button>
                </div>
              )}
              <div className="ci"><textarea placeholder={replyTo ? `Ответить ${replyTo.au}...` : "Написать..."} value={ct} onChange={e => setCt(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); AC(); } }} /><button className="btn bp" onClick={AC}><Send size={15} /></button></div>
            </div>
          </>) : <div className="sde"><MessageCircle size={40} /><p>Выберите опрос слева</p></div>}
        </div>
      </div>
      </div>

      {/* How it works section */}
      <section className="how-it-works">
        <div className="hiw-in">
          <h2 className="hiw-title">Как всё работает</h2>
          <div className="hiw-steps">
            <div className="hiw-step">
              <div className="hiw-num">1</div>
              <div className="hiw-text">Выберите исследование</div>
            </div>
            <div className="hiw-arrow">→</div>
            <div className="hiw-step">
              <div className="hiw-num">2</div>
              <div className="hiw-text">Пройдите опрос</div>
            </div>
            <div className="hiw-arrow">→</div>
            <div className="hiw-step">
              <div className="hiw-num">3</div>
              <div className="hiw-text">Получите вознаграждение</div>
            </div>
          </div>
        </div>
      </section>

      {/* All modals */}
      {m === "register" && <div className="mo" onClick={() => setM(null)}><div className="md" onClick={e => e.stopPropagation()}>
        <div className="mh"><div className="mt">Регистрация</div><button className="mc" onClick={() => setM(null)}><X size={18} /></button></div>
        <div className="fg2"><label className="fl">Кто вы?</label><div className="rs">
          <div className={`ro ${rf.ro === "recruiter" ? "on" : ""}`} onClick={() => setRf(p => ({ ...p, ro: "recruiter" }))}><div className="roi"><Briefcase size={22} /></div><div className="rot">Рекрутер</div><div className="rod">Создаю опросы</div></div>
          <div className={`ro ${rf.ro === "respondent" ? "on" : ""}`} onClick={() => setRf(p => ({ ...p, ro: "respondent" }))}><div className="roi"><User size={22} /></div><div className="rot">Респондент</div><div className="rod">Участвую в опросах</div></div>
        </div></div>
        <div className="fr"><div className="fg2"><label className="fl">Имя *</label><input className="fi" value={rf.fn} onChange={e => setRf(p => ({ ...p, fn: e.target.value }))} /></div><div className="fg2"><label className="fl">Фамилия *</label><input className="fi" value={rf.ln} onChange={e => setRf(p => ({ ...p, ln: e.target.value }))} /></div></div>
        <div className="fg2"><label className="fl">Почта *</label><input className="fi" type="email" value={rf.em} onChange={e => setRf(p => ({ ...p, em: e.target.value }))} /></div>
        <div className="fg2"><label className="fl">Пароль *</label><div style={{ position: "relative" }}><input className="fi" type={showRegPw ? "text" : "password"} value={rf.pw} onChange={e => setRf(p => ({ ...p, pw: e.target.value }))} style={{ paddingRight: 38 }} /><button type="button" onClick={() => setShowRegPw(p => !p)} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "var(--mu)", display: "flex", padding: 0 }}>{showRegPw ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></div>
        <label style={{ display: "flex", alignItems: "flex-start", gap: 8, fontSize: 11, color: "var(--mu)", marginBottom: 14, cursor: "pointer", lineHeight: 1.4 }}>
          <input type="checkbox" checked={agree} onChange={e => setAgree(e.target.checked)} style={{ marginTop: 2, flexShrink: 0 }} />
          <span>Я даю согласие на обработку моих персональных данных в соответствии с <a href="/privacy-policy" target="_blank" rel="noopener noreferrer" className="lnk" style={{ textDecoration: "underline" }} onClick={e => e.stopPropagation()}>Политикой обработки персональных данных</a>.</span>
        </label>
        <button className="btn bp bl" onClick={agree ? RG : () => T("Необходимо согласие на обработку данных")} disabled={!agree} style={!agree ? { opacity: 0.5, cursor: "not-allowed" } : {}}>Зарегистрироваться</button>
        <div className="af">Есть аккаунт?<span className="lnk" onClick={() => setM("login")}>Войти</span></div>
      </div></div>}
      
      {m === "login" && <div className="mo" onClick={() => setM(null)}><div className="md" onClick={e => e.stopPropagation()}>
        <div className="mh"><div className="mt">Вход</div><button className="mc" onClick={() => setM(null)}><X size={18} /></button></div>
        <div className="fg2"><label className="fl">Почта</label><input className="fi" type="email" value={lf.em} onChange={e => setLf(p => ({ ...p, em: e.target.value }))} /></div>
        <div className="fg2"><label className="fl">Пароль</label><div style={{ position: "relative" }}><input className="fi" type={showPw ? "text" : "password"} value={lf.pw} onChange={e => setLf(p => ({ ...p, pw: e.target.value }))} style={{ paddingRight: 38 }} /><button type="button" onClick={() => setShowPw(p => !p)} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "var(--mu)", display: "flex", padding: 0 }}>{showPw ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></div>
        <button className="btn bp bl" onClick={LG}><Lock size={15} /> Войти</button>
        <div className="af"><span className="lnk" onClick={() => setM("forgot")}>Забыли пароль?</span></div>
        <div className="af">Нет аккаунта?<span className="lnk" onClick={() => setM("register")}>Регистрация</span></div>
      </div></div>}
      
      {m === "forgot" && <div className="mo" onClick={() => setM(null)}><div className="md" onClick={e => e.stopPropagation()}>
        <div className="mh"><div className="mt">Восстановление</div><button className="mc" onClick={() => setM(null)}><X size={18} /></button></div>
        <p style={{ fontSize: 13, color: "var(--mu)", marginBottom: 14 }}>Укажите email для восстановления пароля.</p>
        <div className="fg2"><label className="fl">Почта</label><input className="fi" type="email" value={fe} onChange={e => setFe(e.target.value)} /></div>
        <button className="btn bp bl" onClick={FG}><Mail size={15} /> Отправить</button>
        <div className="af"><span className="lnk" onClick={() => setM("login")}>Войти</span></div>
      </div></div>}
      
      {m === "create" && <div className="mo" onClick={() => setM(null)}><div className="md" onClick={e => e.stopPropagation()}>
        <div className="mh"><div className="mt">{ed ? "Редактировать" : "Создать опрос"}</div><button className="mc" onClick={() => setM(null)}><X size={18} /></button></div>
        <div className="fg2"><label className="fl">Название *</label><input className="fi" value={cf.t} onChange={e => setCf(p => ({ ...p, t: e.target.value }))} /></div>
        <div className="fr"><div className="fg2"><label className="fl">Формат</label><select className="fs" value={cf.f} onChange={e => setCf(p => ({ ...p, f: e.target.value }))}><option value="online">Онлайн</option><option value="offline">Офлайн</option><option value="halltest">Холл-тест</option><option value="survey">Опрос-анкета</option></select></div><div className="fg2"><label className="fl">Пол *</label><select className="fs" value={cf.g} onChange={e => setCf(p => ({ ...p, g: e.target.value }))}><option value="all">Все</option><option value="male">Мужчины</option><option value="female">Женщины</option></select></div></div>
        <div className="fr"><div className="fg2"><label className="fl">Город</label><select className="fs" value={cf.c} onChange={e => setCf(p => ({ ...p, c: e.target.value }))}><option value="moscow">Москва</option><option value="spb">Питер</option><option value="other">Другие</option></select></div><div className="fg2"><label className="fl">Бизнес?</label><label className="cbl" style={{ marginTop: 6 }}><input type="checkbox" checked={cf.b} onChange={e => setCf(p => ({ ...p, b: e.target.checked }))} /> Да</label></div></div>
        <div className="fr"><div className="fg2"><label className="fl">Вознаграждение *</label><input className="fi" value={cf.r} onChange={e => setCf(p => ({ ...p, r: e.target.value }))} placeholder="Напр. 1500 руб" /></div><div className="fg2"><label className="fl">Возраст *</label><input className="fi" value={cf.age} onChange={e => setCf(p => ({ ...p, age: e.target.value }))} placeholder="Напр. 18-55" /></div></div>
        <div className="fg2"><label className="fl">Длительность</label><input className="fi" value={cf.d} onChange={e => setCf(p => ({ ...p, d: e.target.value }))} placeholder="Напр. 30 мин" /></div>
        {cf.f !== "online" && cf.f !== "survey" && <div className="fg2"><label className="fl">Адрес / Метро</label><input className="fi" value={cf.a} onChange={e => setCf(p => ({ ...p, a: e.target.value }))} /></div>}
        <div className="fg2"><label className="fl">Описание *</label><textarea className="ft" value={cf.ds} onChange={e => setCf(p => ({ ...p, ds: e.target.value }))} /></div>
        <p style={{ fontSize: 11, color: "var(--mu)", marginBottom: 10 }}>* — обязательные поля</p>
        <div style={{ display: "flex", gap: 8 }}><button className="btn bp bl" onClick={SV}>{ed ? "Сохранить" : "Создать"}</button><button className="btn bg2" onClick={() => setM(null)}>Отмена</button></div>
      </div></div>}
      
      {m === "share" && S && <div className="mo" onClick={() => setM(null)}><div className="md" onClick={e => e.stopPropagation()}>
        <div className="mh"><div className="mt">Поделиться</div><button className="mc" onClick={() => setM(null)}><X size={18} /></button></div>
        <div className="so">
          <div className="sopt" onClick={() => { navigator.clipboard?.writeText(window.location.origin + "/survey/" + S.id); T("Скопировано!"); setM(null); }}><Copy size={18} /><span>Скопировать ссылку</span></div>
          <div className="sopt" onClick={() => { T("В Telegram"); setM(null); }}><Send size={18} /><span>В Telegram</span></div>
          <div className="sopt" onClick={() => { T("По Email"); setM(null); }}><Mail size={18} /><span>По Email</span></div>
          <div className="sopt" onClick={() => { OT(S); setM(null); }}><ExternalLink size={18} /><span>Открыть в новой вкладке</span></div>
        </div>
        <div className="slk"><input readOnly value={window.location.origin + "/survey/" + S.id} /><button className="btn bs bsm" onClick={() => { navigator.clipboard?.writeText(window.location.origin + "/survey/" + S.id); T("Скопировано!"); }}><Copy size={13} /></button></div>
      </div></div>}
      
      {m === "profile" && cu && <div className="mo" onClick={() => setM(null)}><div className="md" onClick={e => e.stopPropagation()}>
        <div className="mh"><div className="mt">Профиль</div><button className="mc" onClick={() => setM(null)}><X size={18} /></button></div>
        
        {!editProfile ? (
          <>
            <div className="pi">
              <div className="pa"><User size={28} /></div>
              <div className="pn">{cu.fn} {cu.ln}</div>
              <div className="pe">{cu.em}</div>
              <span className={`prb ${cu.ro === "recruiter" ? "rec" : "rr"}`}>{cu.ro === "recruiter" ? "Рекрутер" : "Респондент"}</span>
              <button className="btn bs bsm" style={{ marginTop: 12 }} onClick={() => setEditProfile(true)}><Edit3 size={13} /> Редактировать</button>
            </div>
            
            {profileData && (
              <div className="ps">
                <div className="pst"><div className="psv">{profileData.surveys}</div><div className="psl">Опросов</div></div>
                <div className="pst"><div className="psv">{profileData.comments}</div><div className="psl">Комментариев</div></div>
              </div>
            )}
            
            {userSurveys.length > 0 && (
              <div style={{ marginTop: 20 }}>
                <h3 style={{ fontSize: 14, marginBottom: 12 }}>Мои опросы ({userSurveys.length})</h3>
                {userSurveys.slice(0, 6).map(s => (
                  <div key={s.id} style={{ padding: 12, background: "var(--pl2)", borderRadius: 8, marginBottom: 8 }}>
                    <div style={{ fontWeight: 600, marginBottom: 4, cursor: "pointer" }} onClick={() => { setM(null); SL(s.id); }}>{s.t}</div>
                    <div style={{ fontSize: 12, color: "var(--mu)", marginBottom: 8 }}>{formatDate(s.dt)} · {s.cm} комментариев</div>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button className="btn bs bsm" onClick={() => { setM(null); ES(s); }}><Edit3 size={12} /> Изменить</button>
                      <button className="btn bd2 bsm" onClick={async () => { await fetch(`${API}/api/surveys/${s.id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } }); setUserSurveys(p => p.filter(x => x.id !== s.id)); setSv(p => p.filter(x => x.id !== s.id)); T("Опрос удалён"); }}><Trash2 size={12} /> Удалить</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            
            {userComments.length > 0 && (
              <div style={{ marginTop: 20 }}>
                <h3 style={{ fontSize: 14, marginBottom: 12 }}>Мои комментарии ({userComments.length})</h3>
                {userComments.slice(0, 6).map(c => (
                  <div key={c.id} style={{ padding: 12, background: "var(--pl2)", borderRadius: 8, marginBottom: 8 }}>
                    <div style={{ fontSize: 12, color: "var(--mu)", marginBottom: 4, cursor: "pointer", textDecoration: "underline" }} onClick={() => { setM(null); SL(c.surveyId); }}>{c.surveyTitle} · {formatDate(c.date)}</div>
                    <div style={{ fontSize: 13, marginBottom: 8 }}>{c.text}</div>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button className="btn bs bsm" onClick={() => setEditingComment(c)}><Edit3 size={12} /> Изменить</button>
                      <button className="btn bd2 bsm" onClick={() => deleteComment(c.id)}><Trash2 size={12} /> Удалить</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            
            {isAdmin && (
              <button className="btn bs bl" style={{ marginTop: 16 }} onClick={() => { setM("admin"); loadAdmin(); }}>
                <Shield size={15} /> Админ панель
              </button>
            )}
            
            <button className="btn bd2 bl" style={{ marginTop: 12 }} onClick={LO}><LogOut size={15} /> Выйти</button>
            <button className="btn bd2 bl" style={{ marginTop: 8, fontSize: 11 }} onClick={async () => { if (confirm("Удалить профиль? Все ваши данные будут удалены безвозвратно.")) { await fetch(`${API}/api/profile`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } }); LO(); T("Профиль удалён"); } }}>Удалить профиль</button>
          </>
        ) : (
          <>
            <div className="fg2"><label className="fl">Имя</label><input className="fi" value={pf.fn} onChange={e => setPf(p => ({ ...p, fn: e.target.value }))} /></div>
            <div className="fg2"><label className="fl">Фамилия</label><input className="fi" value={pf.ln} onChange={e => setPf(p => ({ ...p, ln: e.target.value }))} /></div>
            <div style={{ display: "flex", gap: 8 }}>
              <button className="btn bp" onClick={updateProfile}>Сохранить</button>
              <button className="btn bg2" onClick={() => setEditProfile(false)}>Отмена</button>
            </div>
          </>
        )}
      </div></div>}
      
      {m === "report" && <div className="mo" onClick={() => setM(null)}><div className="md" onClick={e => e.stopPropagation()}>
        <div className="mh"><div className="mt">Пожаловаться</div><button className="mc" onClick={() => setM(null)}><X size={18} /></button></div>
        <div className="fg2"><label className="fl">Тема *</label><input className="fi" value={reportForm.subject} onChange={e => setReportForm(p => ({ ...p, subject: e.target.value }))} placeholder="Напр. Спам или мошенничество" /></div>
        <div className="fg2"><label className="fl">Сообщение *</label><textarea className="ft" value={reportForm.message} onChange={e => setReportForm(p => ({ ...p, message: e.target.value }))} placeholder="Опишите проблему..." /></div>
        <div className="fg2">
          <label className="fl">Прикрепить изображение</label>
          <input type="file" accept="image/*" onChange={e => setReportForm(p => ({ ...p, image: e.target.files?.[0] || null }))} style={{ fontSize: 12 }} />
        </div>
        <button className="btn bp bl" onClick={submitReport}><AlertTriangle size={15} /> Отправить жалобу</button>
      </div></div>}
      
      {m === "contact" && <div className="mo" onClick={() => setM(null)}><div className="md" onClick={e => e.stopPropagation()}>
        <div className="mh"><div className="mt">Написать нам</div><button className="mc" onClick={() => setM(null)}><X size={18} /></button></div>
        <div className="fg2"><label className="fl">Тема *</label><input className="fi" value={reportForm.subject} onChange={e => setReportForm(p => ({ ...p, subject: e.target.value }))} placeholder="Например: Вопрос или предложение" /></div>
        <div className="fg2"><label className="fl">Сообщение *</label><textarea className="ft" value={reportForm.message} onChange={e => setReportForm(p => ({ ...p, message: e.target.value }))} placeholder="Напишите ваше сообщение..." /></div>
        <div className="fg2">
          <label className="fl">Прикрепить изображение</label>
          <input type="file" accept="image/*" onChange={e => setReportForm(p => ({ ...p, image: e.target.files?.[0] || null }))} style={{ fontSize: 12 }} />
        </div>
        <button className="btn bp bl" onClick={submitReport}><Send size={15} /> Отправить</button>
      </div></div>}
      
      {m === "admin" && isAdmin && <div className="mo" onClick={() => setM(null)}><div className="md" style={{ maxWidth: 800 }} onClick={e => e.stopPropagation()}>
        <div className="mh"><div className="mt">Админ панель</div><button className="mc" onClick={() => setM(null)}><X size={18} /></button></div>
        
        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          <button className={`btn ${adminTab === "reports" ? "bp" : "bg2"}`} onClick={() => setAdminTab("reports")}>Жалобы</button>
          <button className={`btn ${adminTab === "surveys" ? "bp" : "bg2"}`} onClick={() => setAdminTab("surveys")}>Опросы</button>
          <button className={`btn ${adminTab === "users" ? "bp" : "bg2"}`} onClick={() => setAdminTab("users")}>Пользователи</button>
        </div>
        
        {adminTab === "reports" && adminData && (
          <div>
            {adminData.length === 0 ? <p style={{ color: "var(--mu)" }}>Нет жалоб</p> : adminData.map((r: any) => (
              <div key={r.id} style={{ padding: 12, background: "var(--pl2)", borderRadius: 8, marginBottom: 8 }}>
                <div style={{ fontSize: 12, color: "var(--mu)", marginBottom: 4 }}>{r.reporterName} · {r.date} · {r.targetType === "survey" ? "Опрос" : "Комментарий"} #{r.targetId}</div>
                <div style={{ fontWeight: 600, marginBottom: 4 }}>{r.subject}</div>
                <div style={{ fontSize: 13, marginBottom: 8 }}>{r.message}</div>
                <span className={`prb ${r.status === "pending" ? "rr" : "rec"}`}>{r.status}</span>
              </div>
            ))}
          </div>
        )}
        
        {adminTab === "surveys" && (
          <div>
            {adminSurveys.length === 0 ? <p style={{ color: "var(--mu)" }}>Нет опросов</p> : adminSurveys.slice(0, 20).map((s: any) => (
              <div key={s.id} style={{ padding: 12, background: "var(--pl2)", borderRadius: 8, marginBottom: 8 }}>
                <div style={{ fontWeight: 600, marginBottom: 4 }}>{s.t}</div>
                <div style={{ fontSize: 12, color: "var(--mu)", marginBottom: 8 }}>{s.an} · {formatDate(s.dt)}</div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button className="btn bs bsm" onClick={async () => { await fetch(`${API}/api/admin/surveys/${s.id}/pin`, { method: "PUT", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ pinned: !s.p }) }); loadAdmin(); T(s.p ? "Опрос откреплён" : "Опрос закреплён"); }}>{s.p ? "Открепить" : "Закрепить"}</button>
                  <button className="btn bd2 bsm" onClick={async () => { if (confirm("Удалить опрос?")) { await fetch(`${API}/api/admin/surveys/${s.id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } }); loadAdmin(); T("Опрос удалён"); } }}><Trash2 size={12} /> Удалить</button>
                </div>
              </div>
            ))}
          </div>
        )}
        
        {adminTab === "users" && (
          <div>
            {adminUsers.length === 0 ? <p style={{ color: "var(--mu)" }}>Нет пользователей</p> : adminUsers.map((u: any) => (
              <div key={u.id} style={{ padding: 12, background: "var(--pl2)", borderRadius: 8, marginBottom: 8 }}>
                <div style={{ fontWeight: 600, marginBottom: 4 }}>{u.firstName} {u.lastName}</div>
                <div style={{ fontSize: 12, color: "var(--mu)", marginBottom: 8 }}>{u.email} · {u.role}</div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button className={`btn ${u.isBlocked ? "bp" : "bd2"} bsm`} onClick={async () => { await fetch(`${API}/api/admin/users/${u.id}/block`, { method: "PUT", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ blocked: !u.isBlocked }) }); loadAdmin(); T(u.isBlocked ? "Пользователь разблокирован" : "Пользователь заблокирован"); }}>{u.isBlocked ? "Разблокировать" : "Заблокировать"}</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div></div>}
      
      {editingComment && <div className="mo" onClick={() => setEditingComment(null)}><div className="md" onClick={e => e.stopPropagation()}>
        <div className="mh"><div className="mt">Редактировать комментарий</div><button className="mc" onClick={() => setEditingComment(null)}><X size={18} /></button></div>
        <div className="fg2"><textarea className="ft" value={editingComment.text} onChange={e => setEditingComment(p => ({ ...p, text: e.target.value }))} /></div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn bp" onClick={updateComment}>Сохранить</button>
          <button className="btn bg2" onClick={() => setEditingComment(null)}>Отмена</button>
        </div>
      </div></div>}

      <footer className="ft">
        <div className="ft-in">
          <div className="ft-left">
            <div className="ft-copy">2026 «Опросы для всей семьи» · oprosv7.vercel.app</div>
            <div className="ft-warn">Участвуйте осознанно. Не отправляйте организаторам деньги и коды из СМС.</div>
            <a href="/privacy-policy" target="_blank" rel="noopener noreferrer" className="ft-link" onClick={e => e.stopPropagation()}>Политика обработки персональных данных</a>
          </div>
          <div className="ft-right">
            <button className="btn bs bsm" onClick={() => setM("contact")}><Mail size={14} /> Написать нам</button>
          </div>
        </div>
      </footer>
      
      {tt && <div className="ts"><CheckCircle size={15} /> {tt}</div>}
    </div>
  );
}