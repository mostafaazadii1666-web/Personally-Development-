"use strict";
/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const fa = n => Number(n).toLocaleString("fa-IR", { maximumFractionDigits: 1 });
const uid = () => Math.random().toString(36).slice(2, 10);
const pad = n => String(n).padStart(2, "0");
const isoDate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const jalali = (d, opt = { weekday: "long", day: "numeric", month: "long" }) =>
  new Intl.DateTimeFormat("fa-IR-u-ca-persian", opt).format(d);
const jalaliISO = iso => iso ? jalali(new Date(iso + "T12:00:00"), { year: "numeric", month: "long", day: "numeric" }) : "";
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const toMin = t => { const [h, m] = (t || "0:0").split(":").map(Number); return h * 60 + m; };

const ICONS = {
  today: '<path d="M12 3v3M5 12H2m20 0h-3M6 6 4 4m14 2 2-2M7 14a5 5 0 1 1 10 0v2H7z"/><path d="M4 20h16"/>',
  habits: '<path d="m4 12 5 5L20 6"/>',
  plan: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4m6-4v4"/>',
  sleep: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  journal: '<path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h4"/>',
  more: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/>'
};
const icon = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[k]}</svg>`;
const TABS = [["today", "امروز"], ["habits", "عادت‌ها"], ["plan", "برنامه"], ["sleep", "خواب و ورزش"], ["journal", "ژورنال"], ["more", "بیشتر"]];

/* ---------- data ---------- */
const KEY = "masir-rosd-data-v1";
function defaults() {
  const S = (time, title, mins, skill, notify = true) => ({ id: uid(), time, title, mins, skill, notify });
  return {
    schedule: [
      S("06:00", "بیدار شدن بدون موبایل، یک لیوان آب، مرتب کردن تخت", 5, "دیسیپلین"),
      S("06:05", "تنفس ۴-۶ (۳ دقیقه) و کشش سبک", 5, "آرام‌سازی ذهن"),
      S("06:10", "شکرگذاری ۳ مورد همراه با «چرا»", 5, "شکرگذاری"),
      S("06:15", "تخلیه ذهن: نوشتن همه نگرانی‌ها روی کاغذ", 5, "ضد Overthinking"),
      S("06:20", "انتخاب ۳ کار مهم روز (MIT)", 5, "مدیریت زمان"),
      S("06:25", "تأکید مثبت و تجسم موفقیت روز", 5, "اعتماد به نفس"),
      S("06:30", "پیاده‌روی / ورزش", 10, "تاب‌آوری"),
      S("09:00", "ساعت طلایی: مهم‌ترین کار فکری، موبایل سکوت", 75, "تمرکز"),
      S("10:00", "پنجره پاسخ‌گویی اول (ایمیل و پیام)", 20, "مدیریت زمان"),
      S("13:00", "پنجره پاسخ‌گویی دوم + ناهار", 20, "مدیریت زمان"),
      S("13:30", "پیاده‌روی ۱۰ دقیقه‌ای بعد از ناهار", 10, "انرژی"),
      S("14:00", "بلوک تمرکز دوم (پومودورو ۲۵/۵) — قطع کافئین", 45, "تمرکز"),
      S("16:00", "پنجره پاسخ‌گویی سوم", 20, "مدیریت زمان"),
      S("17:00", "مرور کارهای باز و تعیین ساعت پایان کار", 10, "دیسیپلین"),
      S("17:30", "زمان نگرانی ۱۵ دقیقه‌ای: تبدیل نگرانی به اقدام", 15, "ضد Overthinking"),
      S("22:00", "کنار گذاشتن صفحه‌نمایش", 5, "خواب"),
      S("22:15", "تخلیه ذهن شبانه + ۳ شکرگذاری", 8, "ضد Overthinking"),
      S("22:25", "مرور روز، ثبت ۳ پیروزی و ژورنال هیجانی", 10, "هوش هیجانی"),
      S("22:40", "تنفس ۴-۶ در تخت", 3, "آرام‌سازی"),
      S("23:00", "خواب (هدف ۷ ساعت)", 0, "تاب‌آوری")
    ],
    habits: ["بیدار شدن ۶ صبح", "تنفس ۴-۶", "شکرگذاری صبح", "تخلیه ذهن صبح", "۳ کار مهم (MIT)", "پیاده‌روی / ورزش",
      "ساعت طلایی", "پنجره‌های پاسخ‌گویی", "بلوک تمرکز دوم", "زمان نگرانی ۱۵ دقیقه‌ای", "تبدیل فکر به اقدام",
      "یک کار ترسناک", "بدون کافئین بعد از ۱۴", "قطع صفحه‌نمایش ساعت ۲۲", "تخلیه ذهن و شکرگذاری شبانه",
      "مرور روز و ثبت پیروزی‌ها", "خواب سر ساعت هدف"].map(title => ({ id: uid(), title })),
    checks: {}, sleep: [], journal: [],
    settings: { notify: true, sleepGoal: 7, evening: true, eveningTime: "21:30" },
    sent: {}
  };
}
let DB = (() => { try { return Object.assign(defaults(), JSON.parse(localStorage.getItem(KEY))); } catch (e) { return defaults(); } })();
const save = () => localStorage.setItem(KEY, JSON.stringify(DB));
const toast = msg => { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 2200); };

/* ---------- form definitions (add / edit / delete for every section) ---------- */
const FORMS = {
  schedule: { name: "فعالیت", list: "schedule", fields: [
    ["time", "ساعت", "time", true], ["title", "عنوان فعالیت", "text", true], ["mins", "مدت (دقیقه)", "number"],
    ["skill", "مهارت هدف", "text"], ["notify", "نوتیفیکیشن برای این فعالیت", "checkbox"]], blank: () => ({ time: "08:00", mins: 10, notify: true }) },
  habits: { name: "عادت", list: "habits", fields: [["title", "نام عادت", "text", true]], blank: () => ({}) },
  sleep: { name: "ثبت خواب و ورزش", list: "sleep", fields: [
    ["date", "تاریخ", "date", true], ["bed", "ساعت خواب", "time"], ["wake", "ساعت بیدار شدن", "time"],
    ["walk", "پیاده‌روی / ورزش (دقیقه)", "number"], ["energy", "انرژی روز (۰ تا ۱۰)", "number"]],
    blank: () => ({ date: isoDate(), bed: "23:00", wake: "06:00", walk: 10, energy: 6 }) },
  journal: { name: "یادداشت ژورنال", list: "journal", fields: [
    ["date", "تاریخ", "date", true], ["gratitude", "۳ شکرگذاری", "textarea"], ["mit", "۳ کار مهم", "textarea"],
    ["worry", "نگرانی‌های روز (برای ۱۷:۳۰)", "textarea"], ["action", "اقدام کوچک برای نگرانی", "textarea"],
    ["emotion", "احساس غالب", "text"], ["trigger", "محرک", "text"], ["reaction", "واکنش من", "text"],
    ["fear", "کار ترسناکی که انجام دادم", "text"], ["wins", "پیروزی‌های امروز", "textarea"],
    ["lesson", "درس امروز", "textarea"], ["score", "امتیاز روز (۰ تا ۱۰)", "number"]], blank: () => ({ date: isoDate() }) }
};
function openForm(kind, id) {
  const f = FORMS[kind], list = DB[f.list];
  const item = id ? list.find(x => x.id === id) : f.blank();
  $("#modalTitle").textContent = (id ? "ویرایش " : "افزودن ") + f.name;
  const form = $("#modalForm");
  form.innerHTML = f.fields.map(([k, label, type, req]) => {
    const v = item[k] ?? "";
    if (type === "textarea") return `<div class="field"><label for="f_${k}">${label}</label><textarea id="f_${k}" name="${k}">${esc(v)}</textarea></div>`;
    if (type === "checkbox") return `<div class="field cb"><label><input type="checkbox" name="${k}" ${item[k] ? "checked" : ""}> ${label}</label></div>`;
    return `<div class="field"><label for="f_${k}">${label}</label><input id="f_${k}" name="${k}" type="${type}" value="${esc(v)}" ${req ? "required" : ""} ${type === "number" ? 'inputmode="decimal" step="any"' : ""}></div>`;
  }).join("") + `<div class="actions"><button class="btn" type="submit">ذخیره تغییرات</button><button class="btn ghost" type="button" data-close>انصراف</button><span class="sp"></span>${id ? '<button class="btn danger" type="button" data-del>حذف</button>' : ""}</div>`;
  $("#modal").hidden = false;
  form.querySelector("input,textarea").focus();
  form.onsubmit = e => {
    e.preventDefault();
    const fd = new FormData(form), out = id ? item : { id: uid() };
    f.fields.forEach(([k, , type]) => {
      out[k] = type === "checkbox" ? form.elements[k].checked : type === "number" ? (fd.get(k) === "" ? "" : Number(fd.get(k))) : fd.get(k);
    });
    if (!id) list.push(out);
    save(); closeModal(); render(); toast("ذخیره شد");
  };
  form.querySelector("[data-close]").onclick = closeModal;
  const del = form.querySelector("[data-del]");
  if (del) del.onclick = () => {
    if (!confirm("این مورد حذف شود؟")) return;
    DB[f.list] = list.filter(x => x.id !== id);
    if (kind === "habits") Object.keys(DB.checks).forEach(d => DB.checks[d] = DB.checks[d].filter(h => h !== id));
    save(); closeModal(); render(); toast("حذف شد");
  };
}
const closeModal = () => { $("#modal").hidden = true; };
$("#modal").addEventListener("mousedown", e => { if (e.target.id === "modal") closeModal(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });

/* ---------- state & derived ---------- */
let tab = localStorage.getItem("masir-tab") || "today";
const checked = (d = isoDate()) => DB.checks[d] || [];
function streak(hid) {
  let n = 0, d = new Date();
  if (!checked(isoDate(d)).includes(hid)) d.setDate(d.getDate() - 1);
  while (checked(isoDate(d)).includes(hid)) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function lastDays(n) { const a = []; for (let i = n - 1; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); a.push(isoDate(d)); } return a; }
function sleepHours(s) {
  if (!s.bed || !s.wake) return null;
  let m = toMin(s.wake) - toMin(s.bed); if (m <= 0) m += 1440; return m / 60;
}
const sortedSchedule = () => [...DB.schedule].sort((a, b) => toMin(a.time) - toMin(b.time));
const editBtn = (k, id) => `<button class="btn ghost sm" data-edit="${k}:${id}">ویرایش</button>`;

/* ---------- views ---------- */
const V = {};
V.today = () => {
  const hs = DB.habits, done = checked().filter(id => hs.some(h => h.id === id)).length;
  const pct = hs.length ? Math.round(done / hs.length * 100) : 0;
  const now = new Date(), nowM = now.getHours() * 60 + now.getMinutes();
  const sch = sortedSchedule(), next = sch.find(s => toMin(s.time) >= nowM);
  const nextHtml = next ? `<div class="card next"><div class="muted">فعالیت بعدی</div><div class="row between wrap"><b>${esc(next.title)}</b><span class="time">${fmtT(next.time)}</span></div></div>` : `<div class="card next"><b>برنامه امروز تمام شد.</b><div class="muted">ردیاب را کامل کن و سر وقت بخواب.</div></div>`;
  return `<div class="card hero"><div class="ring" style="--p:${pct}"><span>${fa(pct)}٪</span></div>
    <div><h2>${fa(done)} از ${fa(hs.length)} عادت امروز انجام شد</h2><div class="muted">${done === hs.length && hs.length ? "عالی بود! امروز را کامل کردی." : "هر تیک، یک رأی به آدمی است که می‌خواهی باشی."}</div></div></div>
    ${nextHtml}
    <div class="card"><h2>عادت‌های امروز</h2>${hs.length ? hs.map(h => habitRow(h, false)).join("") : '<div class="empty">هنوز عادتی نداری. از تب «عادت‌ها» اضافه کن.</div>'}</div>
    <div class="card"><h2>برنامه امروز</h2>${sch.map(s => { const past = toMin(s.time) < nowM; return `<div class="item" style="${past ? "opacity:.55" : ""}"><span class="time">${fmtT(s.time)}</span><div class="grow">${esc(s.title)}</div>${s.notify ? '<span class="tag">🔔</span>' : ""}</div>`; }).join("") || '<div class="empty">برنامه‌ای ثبت نشده است.</div>'}</div>`;
};
const fmtT = t => (t || "").replace(/\d/g, d => "۰۱۲۳۴۵۶۷۸۹"[d]);
function habitRow(h, full) {
  const on = checked().includes(h.id), st = streak(h.id);
  const dots = full ? `<div class="dots" title="۱۴ روز اخیر">${lastDays(14).map(d => `<i class="${checked(d).includes(h.id) ? "on" : ""}"></i>`).join("")}</div>` : "";
  return `<div class="item ${on ? "done" : ""}"><button class="chk ${on ? "on" : ""}" data-toggle="${h.id}" aria-label="انجام شد" aria-pressed="${on}">${on ? "✓" : ""}</button>
    <div class="grow"><b>${esc(h.title)}</b>${st ? `<div class="muted">🔥 ${fa(st)} روز پیاپی</div>` : ""}${dots}</div>${full ? editBtn("habits", h.id) : ""}</div>`;
}
V.habits = () => `<div class="row between"><h2>عادت‌ها و ردیاب</h2><button class="btn" data-add="habits">افزودن عادت</button></div>
  <div class="card">${DB.habits.length ? DB.habits.map(h => habitRow(h, true)).join("") : '<div class="empty">اولین عادتت را اضافه کن. پیشنهاد: «شکرگذاری صبح».</div>'}</div>
  <p class="muted">قانون طلایی: هیچ‌وقت دو روز پشت‌سرهم از قلم نینداز. مربع‌های سبز، ۱۴ روز اخیر هستند.</p>`;
V.plan = () => {
  const sch = sortedSchedule(), tot = sch.reduce((a, s) => a + (Number(s.mins) || 0), 0);
  return `<div class="row between"><h2>برنامه روزانه</h2><button class="btn" data-add="schedule">افزودن فعالیت</button></div>
  <div class="grid2"><div class="stat"><span class="muted">تعداد فعالیت‌ها</span><b>${fa(sch.length)}</b></div><div class="stat"><span class="muted">مجموع زمان (دقیقه)</span><b>${fa(tot)}</b></div></div>
  <div class="card">${sch.map(s => `<div class="item"><span class="time">${fmtT(s.time)}</span><div class="grow"><b>${esc(s.title)}</b><div class="muted">${s.mins ? fa(s.mins) + " دقیقه" : ""} ${s.skill ? `<span class="tag">${esc(s.skill)}</span>` : ""} ${s.notify ? "🔔" : "🔕"}</div></div>${editBtn("schedule", s.id)}</div>`).join("") || '<div class="empty">برنامه خالی است. یک فعالیت اضافه کن.</div>'}</div>`;
};
V.sleep = () => {
  const L = [...DB.sleep].sort((a, b) => b.date.localeCompare(a.date)), g = Number(DB.settings.sleepGoal) || 7;
  const hrs = L.map(sleepHours).filter(x => x != null), avg = hrs.length ? hrs.reduce((a, b) => a + b, 0) / hrs.length : 0;
  const walk = L.filter(s => s.walk > 0).length;
  return `<div class="row between"><h2>خواب و ورزش</h2><button class="btn" data-add="sleep">ثبت جدید</button></div>
  <div class="grid2"><div class="stat"><span class="muted">میانگین خواب (ساعت)</span><b>${hrs.length ? fa(avg) : "—"}</b></div>
  <div class="stat"><span class="muted">هدف خواب</span><b>${fa(g)}</b></div><div class="stat"><span class="muted">روزهای ورزش</span><b>${fa(walk)}</b></div></div>
  <div class="card">${L.map(s => { const h = sleepHours(s), diff = h == null ? null : h - g; return `<div class="item"><div class="grow"><b>${jalaliISO(s.date)}</b>
  <div class="muted">خواب ${fmtT(s.bed)} تا ${fmtT(s.wake)}${h != null ? ` — ${fa(h)} ساعت (<span style="color:${diff >= 0 ? "var(--ok)" : "var(--bad)"}">${diff >= 0 ? "+" : ""}${fa(diff)}</span>)` : ""} · ورزش ${fa(s.walk || 0)} دقیقه · انرژی ${fa(s.energy || 0)}</div></div>${editBtn("sleep", s.id)}</div>`; }).join("") || '<div class="empty">هنوز چیزی ثبت نشده. هر صبح ۳۰ ثانیه برای ثبت خواب کافی است.</div>'}</div>`;
};
V.journal = () => {
  const L = [...DB.journal].sort((a, b) => b.date.localeCompare(a.date));
  const sc = L.filter(j => j.score !== "" && j.score != null), avg = sc.length ? sc.reduce((a, b) => a + Number(b.score), 0) / sc.length : 0;
  const line = (l, v) => v ? `<p><span class="muted">${l}:</span> ${esc(v)}</p>` : "";
  return `<div class="row between"><h2>ژورنال روزانه</h2><button class="btn" data-add="journal">یادداشت جدید</button></div>
  <div class="grid2"><div class="stat"><span class="muted">تعداد یادداشت‌ها</span><b>${fa(L.length)}</b></div><div class="stat"><span class="muted">میانگین امتیاز روز</span><b>${sc.length ? fa(avg) : "—"}</b></div></div>
  ${L.map(j => `<div class="card jcard"><div class="row between"><h3>${jalaliISO(j.date)}${j.score !== "" && j.score != null ? ` · امتیاز ${fa(j.score)}` : ""}</h3>${editBtn("journal", j.id)}</div>
  ${line("شکرگذاری", j.gratitude)}${line("کارهای مهم", j.mit)}${line("نگرانی", j.worry)}${line("اقدام کوچک", j.action)}${line("احساس", j.emotion)}${line("محرک", j.trigger)}${line("واکنش", j.reaction)}${line("کار ترسناک", j.fear)}${line("پیروزی‌ها", j.wins)}${line("درس امروز", j.lesson)}</div>`).join("") || '<div class="empty">اولین یادداشتت را بنویس؛ شب‌ها ۵ دقیقه کافی است.</div>'}`;
};
const TOOLS = [["زمان نگرانی", "هر روز ۱۷:۳۰ برای ۱۵ دقیقه. در طول روز نگرانی را یادداشت کن و بگو «ساعت ۱۷:۳۰ بهش فکر می‌کنم»."],
  ["تبدیل فکر به اقدام", "دقیقاً چه چیزی نگرانم می‌کند؟ کدام بخش در کنترل من است؟ کوچک‌ترین اقدام چیست؟ اگر کنترلی نداری رهایش کن."],
  ["قانون ۱۰-۱۰-۱۰", "این موضوع ۱۰ دقیقه، ۱۰ ماه و ۱۰ سال دیگر چقدر مهم است؟"],
  ["قانون ۷۰٪", "با ۷۰٪ اطلاعات تصمیم بگیر؛ تصمیم سریع و قابل اصلاح بهتر از تصمیم کامل و دیر است."],
  ["۵-۴-۳-۲-۱", "۵ چیز ببین، ۴ چیز لمس کن، ۳ صدا بشنو، ۲ بو و ۱ مزه را حس کن."],
  ["بازنگری شکست", "چه شد؟ چه درسی گرفتم؟ دفعه بعد چه می‌کنم؟ (نه «چرا من؟»)"]];
V.more = () => {
  const s = DB.settings, perm = "Notification" in window ? Notification.permission : "unsupported";
  const permTxt = { granted: "اجازه داده شده", denied: "مسدود شده (از تنظیمات مرورگر باز کن)", default: "هنوز اجازه نداده‌ای", unsupported: "این مرورگر پشتیبانی نمی‌کند" }[perm];
  return `<div class="card"><h2>نوتیفیکیشن</h2><p class="muted">وضعیت: ${permTxt}</p>
  <div class="row wrap" style="margin:10px 0"><button class="btn" data-act="perm">فعال‌سازی اعلان‌ها</button><button class="btn ghost" data-act="test">ارسال اعلان آزمایشی</button></div>
  <label class="switch"><input type="checkbox" data-set="notify" ${s.notify ? "checked" : ""}> اعلان فعالیت‌های برنامه روشن باشد</label>
  <label class="switch"><input type="checkbox" data-set="evening" ${s.evening ? "checked" : ""}> یادآوری شبانه تکمیل ردیاب، ساعت <input type="time" data-set="eveningTime" value="${s.eveningTime}" style="border:1px solid #b7c5cf;border-radius:8px;padding:2px 6px"></label>
  <p class="muted" style="margin-top:8px">برای بهترین نتیجه برنامه را نصب کن و آن را در پس‌زمینه باز بگذار. اعلان‌ها هنگام باز بودن برنامه (حتی در پس‌زمینه) ارسال می‌شوند.</p></div>
  <div class="card"><h2>تنظیمات</h2><div class="field"><label>هدف خواب (ساعت)</label><input type="number" step="0.5" data-set="sleepGoal" value="${s.sleepGoal}" style="max-width:140px;border:1px solid #b7c5cf;border-radius:10px;padding:6px 10px"></div>
  <div class="row wrap"><button class="btn ghost" data-act="export">پشتیبان‌گیری (دانلود)</button><button class="btn ghost" data-act="import">بازیابی از فایل</button><button class="btn danger" data-act="reset">بازگشت به برنامه پیش‌فرض</button></div>
  <input type="file" id="imp" accept="application/json" hidden></div>
  <div class="card tip"><h2>ابزارهای ضد Overthinking</h2>${TOOLS.map(t => `<p><b>${t[0]}:</b> ${t[1]}</p>`).join("")}</div>`;
};

/* ---------- render ---------- */
function render() {
  $("#nav").innerHTML = TABS.map(([k, l]) => `<button class="${k === tab ? "on" : ""}" data-tab="${k}">${icon(k === "habits" ? "habits" : k)}<span>${l}</span></button>`).join("");
  $("#view").innerHTML = V[tab]();
  $("#dateLabel").textContent = jalali(new Date(), { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

/* ---------- events ---------- */
document.addEventListener("click", e => {
  const t = e.target.closest("[data-tab],[data-toggle],[data-add],[data-edit],[data-act]");
  if (!t) return;
  if (t.dataset.tab) { tab = t.dataset.tab; localStorage.setItem("masir-tab", tab); render(); scrollTo(0, 0); }
  else if (t.dataset.toggle) {
    const d = isoDate(), a = DB.checks[d] || (DB.checks[d] = []), id = t.dataset.toggle, i = a.indexOf(id);
    i >= 0 ? a.splice(i, 1) : a.push(id); save(); render();
  }
  else if (t.dataset.add) openForm(t.dataset.add);
  else if (t.dataset.edit) { const [k, id] = t.dataset.edit.split(":"); openForm(k, id); }
  else if (t.dataset.act) act(t.dataset.act);
});
document.addEventListener("change", e => {
  const k = e.target.dataset.set; if (!k) return;
  DB.settings[k] = e.target.type === "checkbox" ? e.target.checked : e.target.type === "number" ? Number(e.target.value) : e.target.value;
  save(); toast("تنظیمات ذخیره شد");
});
async function act(a) {
  if (a === "perm") {
    if (!("Notification" in window)) return toast("این مرورگر از اعلان پشتیبانی نمی‌کند");
    const r = await Notification.requestPermission(); render(); toast(r === "granted" ? "اعلان‌ها فعال شد" : "اجازه داده نشد");
  } else if (a === "test") {
    if (!("Notification" in window) || Notification.permission !== "granted") return toast("ابتدا اعلان‌ها را فعال کن");
    notify("مسیر رشد", "اعلان آزمایشی: همه‌چیز درست کار می‌کند ✓", "test");
  } else if (a === "export") {
    const url = URL.createObjectURL(new Blob([JSON.stringify(DB, null, 1)], { type: "application/json" }));
    const l = document.createElement("a"); l.href = url; l.download = `masir-rosd-backup-${isoDate()}.json`; l.click(); URL.revokeObjectURL(url);
  } else if (a === "import") {
    const inp = $("#imp"); inp.onchange = () => { const f = inp.files[0]; if (!f) return; f.text().then(txt => {
      try { const d = JSON.parse(txt); if (!d.schedule || !d.habits) throw 0; DB = Object.assign(defaults(), d); save(); render(); toast("اطلاعات بازیابی شد"); } catch (_) { toast("فایل معتبر نیست"); } }); };
    inp.click();
  } else if (a === "reset") {
    if (confirm("برنامه و عادت‌ها به حالت پیش‌فرض برمی‌گردد (ثبت‌های خواب، ژورنال و تیک‌ها حفظ می‌شود). ادامه می‌دهی؟")) {
      const d = defaults(); DB.schedule = d.schedule; DB.habits = d.habits; DB.checks = {}; save(); render(); toast("بازنشانی شد");
    }
  }
}

/* ---------- notifications ---------- */
async function notify(title, body, tag) {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  const opts = { body, tag, icon: "icon-192.png", badge: "icon-192.png", lang: "fa", dir: "rtl", vibrate: [120, 60, 120] };
  try {
    const reg = "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : null;
    if (reg) return reg.showNotification(title, opts);
  } catch (_) {}
  new Notification(title, opts);
}
function tick() {
  if (!DB.settings.notify || !("Notification" in window) || Notification.permission !== "granted") return;
  const now = new Date(), nowM = now.getHours() * 60 + now.getMinutes(), day = isoDate(now);
  const fire = (key, title, body, m) => {
    const late = nowM - m;
    if (late >= 0 && late <= 15 && !DB.sent[key]) { DB.sent[key] = 1; notify(title, body, key); save(); }
  };
  DB.schedule.filter(s => s.notify).forEach(s => fire(`${day}:${s.id}`, `ساعت ${fmtT(s.time)}`, s.title, toMin(s.time)));
  if (DB.settings.evening) {
    const left = DB.habits.length - checked().filter(id => DB.habits.some(h => h.id === id)).length;
    if (left > 0) fire(`${day}:evening`, "ردیاب امروز", `${fa(left)} عادت هنوز تیک نخورده. قبل از خواب کامل کن.`, toMin(DB.settings.eveningTime));
  }
  // prune old keys
  Object.keys(DB.sent).forEach(k => { if (k.slice(0, 10) < isoDate(new Date(Date.now() - 3 * 864e5))) delete DB.sent[k]; });
}

/* ---------- PWA ---------- */
let deferred;
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferred = e; $("#installBtn").hidden = false; });
$("#installBtn").onclick = async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; $("#installBtn").hidden = true; };
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

render(); tick();
setInterval(tick, 20000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) { tick(); render(); } });
