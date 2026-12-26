import { useState, useEffect } from "react";
import { Users, User, MapPin, Clock, Coins, Plus, Edit3, Trash2, Share2, ExternalLink, LogOut, Globe, MessageCircle, X, Mail, Lock, Briefcase, CheckCircle, Copy, Send, Search, Calendar, RotateCcw, ClipboardList } from "lucide-react";

const API = process.env.REACT_APP_API_URL || "https://server-mu-beige-28.vercel.app";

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
  const [f, setF] = useState({ f: [] as string[], g: [] as string[], c: [] as string[], b: false });
  const [m, setM] = useState<string | null>(null);
  const [ed, setEd] = useState<any>(null);
  const [tt, setTt] = useState<string | null>(null);
  const [ct, setCt] = useState("");
  const [rf, setRf] = useState({ fn: "", ln: "", em: "", pw: "", ro: "respondent" });
  const [agree, setAgree] = useState(false);
  const [lf, setLf] = useState({ em: "", pw: "" });
  const [cf, setCf] = useState({ t: "", f: "online", g: "all", c: "other", b: false, r: "", d: "", a: "", age: "", ds: "" });
  const [fe, setFe] = useState("");

  const S = sv.find(s => s.id === sl);
  const IR = cu?.ro === "recruiter";
  const CE = (s: any) => IR && s.ai === cu?.id;

  // Fetch surveys
  useEffect(() => {
    const params = new URLSearchParams();
    if (f.f.length) params.set("format", f.f.join(","));
    if (f.g.length) params.set("gender", f.g[0]);
    if (f.c.length) params.set("city", f.c.join(","));
    if (f.b) params.set("business", "true");
    fetch(`${API}/api/surveys?${params}`)
      .then(r => r.json())
      .then(setSv)
      .catch(console.error);
  }, [f]);

  // Fetch full survey when selected
  useEffect(() => {
    if (!sl) return;
    fetch(`${API}/api/surveys/${sl}`)
      .then(r => r.json())
      .then(data => setSv(prev => prev.map(s => s.id === sl ? data : s)))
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
      // Refresh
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
      body: JSON.stringify(lf)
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
    T("Вы вышли");
  };

  const AC = async () => {
    if (!ct.trim() || !sl) return;
    const res = await fetch(`${API}/api/surveys/${sl}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ text: ct })
    });
    if (res.ok) {
      setCt("");
      T("Комментарий добавлен");
      // Refresh survey
      const data = await fetch(`${API}/api/surveys/${sl}`).then(r => r.json());
      setSv(prev => prev.map(s => s.id === sl ? data : s));
    }
  };

  const OT = (s: any) => T("Опрос «" + s.t + "» открыт в новой вкладке");
  const FG = () => { if (!fe) { T("Введите email"); return; } T("Письмо отправлено на " + fe); setM("login"); };
  const TF = (k: string, v: string) => setF(p => {
    const cur = p[k as keyof typeof p];
    if (k === 'b') return { ...p, b: !p.b };
    const arr = cur as string[];
    return { ...p, [k]: arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v] };
  });
  const RST = () => { setF({ f: [], g: [], c: [], b: false }); T("Фильтры сброшены"); };
  const hasFilters = f.f.length > 0 || f.g.length > 0 || f.c.length > 0 || f.b;
  const BC = (f: string) => f === "online" ? "bo" : f === "offline" ? "bf" : f === "survey" ? "bs" : "bh";
  const BI = (f: string) => f === "online" ? <Globe size={11} /> : f === "offline" ? <MapPin size={11} /> : f === "survey" ? <ClipboardList size={11} /> : <Users size={11} />;

  return (
    <div className="app">
      <header className="hd">
        <div className="hl"><CheckCircle size={22} /><span>Опросы для всей семьи</span></div>
        <div className="ha">
          {cu ? (
            <div className="ub" onClick={() => setM("profile")}>
              <User size={15} /><span className="ubn">{cu.fn}</span>
              <span className={`ubr ${cu.ro === "recruiter" ? "" : "resp"}`}>{cu.ro === "recruiter" ? "Рекр." : "Респ."}</span>
            </div>
          ) : (<><button className="btn bg2 bsm" onClick={() => setM("login")}>Войти</button><button className="btn bp bsm" onClick={() => setM("register")}>Регистрация</button></>)}
        </div>
      </header>

      <section className="hero" id="hero">
        <div className="hero-in">
          <div className="hero-text">
            <h1 className="hero-title">Сообщество<br/>платных исследований</h1>
            <p className="hero-sub">Ваше мнение важно и ценно</p>
            <p className="hero-desc">Находите интересные опросы, делитесь опытом и получайте честное вознаграждение за своё время.</p>
            <div className="hero-btns">
              <button className="btn bp" onClick={() => document.getElementById('ms')?.scrollIntoView({ behavior: 'smooth' })}>Смотреть опросы</button>
              <button className="btn bs" onClick={() => setM("register")}>Присоединиться</button>
            </div>
            <div className="hero-feats">
              <span className="hero-feat"><CheckCircle size={14} /> Без оплаты</span>
              <span className="hero-feat"><CheckCircle size={14} /> Любой опыт</span>
              <span className="hero-feat"><CheckCircle size={14} /> Мгновенные выплаты</span>
            </div>
          </div>
        </div>
      </section>

      <div id="ms" className="ms-wrap">
      <div className="fb">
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
        {hasFilters && <button className="frst" onClick={RST}><RotateCcw size={12} /> Сбросить</button>}
      </div>
      <div className="cb"><button className="cbtn" onClick={() => { if (!cu) { T("Войдите"); setM("login"); return; } if (!IR) { T("Только рекрутеры"); return; } setEd(null); setCf({ t: "", f: "online", g: "all", c: "other", b: false, r: "", d: "", a: "", age: "", ds: "" }); setM("create"); }}><Plus size={15} /> Создать опрос</button></div>
      <div className="ml">
        <div className="sl">
          {sv.length === 0 ? <div className="es"><Search size={40} /><p>Загрузка...</p></div> : sv.map(s => (
            <div key={s.id} className={`sc ${rd.has(s.id) ? "rd" : ""} ${sl === s.id ? "sel" : ""}`} onClick={() => SL(s.id)}>
              <div className="sch"><div className="st">{s.t}</div><div className="sca">
                <button className="ib" onClick={e => { e.stopPropagation(); OT(s); }}><ExternalLink size={13} /></button>
                <button className="ib" onClick={e => { e.stopPropagation(); setSl(s.id); setM("share"); }}><Share2 size={13} /></button>
                {CE(s) && <><button className="ib" onClick={e => { e.stopPropagation(); ES(s); }}><Edit3 size={13} /></button><button className="ib dg" onClick={e => { e.stopPropagation(); DS(s.id); }}><Trash2 size={13} /></button></>}
              </div></div>
              <div className="sm">
                <span className={`sb ${BC(s.f)}`}>{BI(s.f)} {FL[s.f]}</span><span className="sb bg">{GL[s.g]}</span><span className="sb bc"><MapPin size={9} /> {CL[s.c]}</span>
                {s.b && <span className="sb bb">Бизнес</span>}
                <span className="sb brw"><Coins size={10} /> {s.r}</span><span className="sb bt"><Clock size={9} /> {s.d}</span>
              </div>
              {s.a && <div className="sa"><MapPin size={11} /> {s.a}</div>}
              <div className="scf"><div className="sau"><User size={11} /> {s.an}{s.ar === "recruiter" && <span className="ubr" style={{ fontSize: 8, padding: "1px 5px" }}>Р</span>}</div><div style={{ display: "flex", alignItems: "center", gap: 3, fontSize: 11, color: "var(--mu)" }}><MessageCircle size={11} /> {s.cm}</div></div>
            </div>
          ))}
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
            <div className="dau"><div className="pa" style={{ width: 36, height: 36, margin: 0 }}><User size={18} /></div><div className="dai"><div className="dan">{S.an}</div><div className="dar">{S.ar === "recruiter" ? "Рекрутер" : "Респондент"}</div></div></div>
            <div className="da">
              <button className="btn bs" onClick={() => OT(S)}><ExternalLink size={15} /> Открыть в новой вкладке</button>
              <button className="btn bs" onClick={() => setM("share")}><Share2 size={15} /> Поделиться</button>
              {CE(S) && <><button className="btn bs" onClick={() => ES(S)}><Edit3 size={15} /> Изменить</button><button className="btn bd2" onClick={() => DS(S.id)}><Trash2 size={15} /> Удалить</button></>}
            </div>
            <div className="cs"><div className="ct"><MessageCircle size={16} /> Комментарии ({Array.isArray(S.cm) ? S.cm.length : S.cm})</div>
              {(!Array.isArray(S.cm) || S.cm.length === 0) ? <p style={{ color: "var(--mu)", fontSize: 13, marginBottom: 12 }}>Пока нет комментариев.</p> : S.cm.map((c: any) => (
                <div key={c.id} className="cm"><div className="cmh"><span className="cma">{c.au}</span><span className="cmd">{c.dt}</span></div><div className="cmt">{c.tx}</div></div>
              ))}
              <div className="ci"><textarea placeholder="Написать..." value={ct} onChange={e => setCt(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); AC(); } }} /><button className="btn bp" onClick={AC}><Send size={15} /></button></div>
            </div>
          </>) : <div className="sde"><MessageCircle size={40} /><p>Выберите опрос слева</p></div>}
        </div>
      </div>
      </div>

      {m === "register" && <div className="mo" onClick={() => setM(null)}><div className="md" onClick={e => e.stopPropagation()}>
        <div className="mh"><div className="mt">Регистрация</div><button className="mc" onClick={() => setM(null)}><X size={18} /></button></div>
        <div className="fg2"><label className="fl">Кто вы?</label><div className="rs">
          <div className={`ro ${rf.ro === "recruiter" ? "on" : ""}`} onClick={() => setRf(p => ({ ...p, ro: "recruiter" }))}><div className="roi"><Briefcase size={22} /></div><div className="rot">Рекрутер</div><div className="rod">Создаю опросы</div></div>
          <div className={`ro ${rf.ro === "respondent" ? "on" : ""}`} onClick={() => setRf(p => ({ ...p, ro: "respondent" }))}><div className="roi"><User size={22} /></div><div className="rot">Респондент</div><div className="rod">Участвую в опросах</div></div>
        </div></div>
        <div className="fr"><div className="fg2"><label className="fl">Имя *</label><input className="fi" value={rf.fn} onChange={e => setRf(p => ({ ...p, fn: e.target.value }))} /></div><div className="fg2"><label className="fl">Фамилия *</label><input className="fi" value={rf.ln} onChange={e => setRf(p => ({ ...p, ln: e.target.value }))} /></div></div>
        <div className="fg2"><label className="fl">Почта *</label><input className="fi" type="email" value={rf.em} onChange={e => setRf(p => ({ ...p, em: e.target.value }))} /></div>
        <div className="fg2"><label className="fl">Пароль *</label><input className="fi" type="password" value={rf.pw} onChange={e => setRf(p => ({ ...p, pw: e.target.value }))} /></div>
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
        <div className="fg2"><label className="fl">Пароль</label><input className="fi" type="password" value={lf.pw} onChange={e => setLf(p => ({ ...p, pw: e.target.value }))} /></div>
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
        <div className="pi"><div className="pa"><User size={28} /></div><div className="pn">{cu.fn} {cu.ln}</div><div className="pe">{cu.em}</div><span className={`prb ${cu.ro === "recruiter" ? "rec" : "rr"}`}>{cu.ro === "recruiter" ? "Рекрутер" : "Респондент"}</span></div>
        <div className="ps"><div className="pst"><div className="psv">{sv.filter(s => s.ai === cu.id).length}</div><div className="psl">Опросов</div></div><div className="pst"><div className="psv">{sv.reduce((a, s) => a + (Array.isArray(s.cm) ? s.cm.length : 0), 0)}</div><div className="psl">Коммент.</div></div></div>
        <button className="btn bd2 bl" onClick={LO}><LogOut size={15} /> Выйти</button>
      </div></div>}
      {tt && <div className="ts"><CheckCircle size={15} /> {tt}</div>}
    </div>
  );
}