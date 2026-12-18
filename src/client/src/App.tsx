import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";
const FIELDS = actionFields<typeof Actions>();

type Item = ApiResponse<typeof api, "getState">["items"][number];
const DAYS = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
const GACHA: [string, string, string][] = [
["草莓发夹", "N", "🍓"], ["星星贴纸", "N", "⭐"], ["云朵抱枕", "N", "☁️"], ["柠檬汽水", "N", "🍋"],
["樱花伞", "R", "🌸"], ["复古相机", "R", "📷"], ["猫耳耳机", "R", "🎧"], ["彩虹围巾", "R", "🌈"],
["月亮台灯", "SR", "🌙"], ["水晶雪球", "SR", "🔮"], ["金色扭蛋王冠", "SSR", "👑"], ["流星许愿瓶", "SSR", "🌠"],
];
const PHRASES = ["今天的风好舒服，慢慢走也没关系哦。", "看到好看的云记得告诉我！", "步子不用大，心情要大。", "累了就停下来喝口水，我陪你。", "这条路的晚霞一定很美。", "出门就是胜利，你已经很棒啦。"];
const REPLIES: [string[], string[]][] = [
[["累", "困", "疲惫"], ["辛苦啦，今天就别硬撑了，泡杯热饮靠一会儿吧。", "累的时候先休息，剩下的事明天也不会跑掉的。"]],
[["开心", "高兴", "好耶", "成功"], ["哇！我就知道你可以！快跟我讲讲细节～", "太好啦，今天的好运要存起来慢慢用！"]],
[["吃", "饿", "饭", "奶茶"], ["说到吃的我就来劲了，今天想吃甜的还是咸的？", "好好吃饭是正经事，先点单再聊天！"]],
[["散步", "出门", "走走"], ["好呀，切到散步模式，我陪你一起出门！", "记得带水和纸巾，我们出发～"]],
[["画", "绘画"], ["去子应用的绘画辅助摇个题材吧，我陪你画。", "先随便涂两笔，灵感会自己找上门的。"]],
[["歌", "音乐"], ["歌单推荐里按心情挑一首，音量开大一点！", "今天适合一首轻快的，跟着哼就对了。"]],
[["难过", "伤心", "哭", "烦"], ["我在呢，不用马上好起来，先陪你待一会儿。", "把烦心事说给我听，说出来会轻一点。"]],
];
const GENERIC = ["嗯嗯，然后呢？我想听下去。", "原来如此～今天也发生了不少事呢。", "嘿嘿，和你聊天时间过得好快。", "记下来了！以后这就是我们的回忆啦。", "那接下来你打算怎么办？我站你这边。"];
const pick = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)]?? a[0] as T;

export function App() {
const qc = useQueryClient();
const q = useQuery({ queryKey: ["state"], queryFn: () => api.getState({})});
const inv = () => qc.invalidateQueries({ queryKey: ["state"]});
const setKv = useMutation({ mutationFn: (v: { key: string; value: string}) => api.setKv(v), onSuccess: inv});
const add = useMutation({ mutationFn: (v: { kind: string; title: string; body?: string; extra?: string}) => api.addItem({ body: "", extra: "",...v}), onSuccess: inv});
const tog = useMutation({ mutationFn: (v: { id: number; done: boolean}) => api.toggleItem(v), onSuccess: inv});
const del = useMutation({ mutationFn: (id: number) => api.deleteItem({ id}), onSuccess: inv});
const samples = useMutation({ mutationFn: () => api.loadSamples({}), onSuccess: inv});
const clearSamples = useMutation({ mutationFn: () => api.clearSamples({}), onSuccess: inv});

const kv = q.data?.kv?? {}; const items = q.data?.items?? [];
const mode = kv.mode === "walk"? "walk": "home";
const nick = kv.nick || "你"; const comp = kv.comp || "小暖"; const pet = kv.pet || "毛孩子";
const coins = parseInt(kv.coins || "20", 10) || 0; const affection = parseInt(kv.affection || "12", 10) || 0;
const [tab, setTab] = useState("home"); const [sub, setSub] = useState("");
const [onboard, setOnboard] = useState({ nick: "", comp: "", pet: ""});
const today = new Date(); const todayStr = today.toISOString().slice(0, 10);
const weekday = (today.getDay() + 6) % 7;
const byKind = (k: string) => items.filter(i => i.kind === k);
const schedules = byKind("schedule");
const todaySched = schedules.filter(s => parseInt(s.extra.split("|")[0] || "-1", 10) === weekday);

if (q.isPending) return <div className="min-h-screen grid place-items-center bg-[#fff5f7] text-[#2b2135]">打开主页中…</div>;
if (q.error) return <div className="min-h-screen grid place-items-center bg-[#fff5f7] p-6 text-center">加载失败，请下拉重试。</div>;

const walk = mode === "walk";
const bg = walk? "bg-[#eefaf5]": "bg-[#fff5f7]";
const accent = walk? "bg-[#2bb3a3]": "bg-[#ff6b9d]";
const accentText = walk? "text-[#178a7d]": "text-[#e14b82]";

return (
<div className={`min-h-screen ${bg} text-[#2b2135] transition-colors`}>
<SafeAreaTopScrim backgroundColor={walk? "#eefaf5": "#fff5f7"} />
<main className="mx-auto max-w-3xl px-4 pb-28 pt-3">
{/* 模式切换 */}
<div className="grid grid-cols-2 gap-2 rounded-[28px] bg-white/80 p-2 shadow-sm" role="tablist" aria-label="模式切换">
{([["home", "🏠 居家模式"], ["walk", "🌿 散步模式"]] as const).map(([m, label]) => (
<button key={m} role="tab" aria-selected={mode === m} onClick={() => setKv.mutate({ key: "mode", value: m})}
className={`rounded-[22px] py-3 text-base font-bold ${mode === m? (m === "walk"? "bg-[#2bb3a3] text-white": "bg-[#ff6b9d] text-white"): "text-[#8a7d95]"}`}>{label}</button>
))}
</div>

{/* 角色卡 */}
<section className={`mt-3 overflow-hidden rounded-[28px] p-5 text-white shadow ${walk? "bg-gradient-to-br from-[#2bb3a3] to-[#57c8b4]": "bg-gradient-to-br from-[#ff6b9d] to-[#ff9e7d]"}`}>
<div className="flex items-center gap-4">
<div className="grid h-20 w-20 shrink-0 place-items-center rounded-full bg-white/25 text-4xl" aria-hidden>{walk? "🧢": "🎀"}</div>
<div className="min-w-0">
<p className="text-sm opacity-90">{today.getMonth() + 1}月{today.getDate()}日 {DAYS[weekday]} · {walk? "出门陪伴中": "在家陪你"}</p>
<h1 className="text-2xl font-black">{comp} {walk? "陪你散步": "的小屋"}</h1>
<p className="mt-1 text-sm opacity-95">{walk? pick(PHRASES): `${nick}，今天想先做点什么？聊天、扭蛋还是看看日程？`}</p>
</div>
</div>
<div className="mt-4 flex flex-wrap items-center gap-2 text-sm font-bold">
<span className="rounded-full bg-white/25 px-3 py-1">💗 好感度 {affection}</span>
<span className="rounded-full bg-white/25 px-3 py-1">🪙 扭蛋币 {coins}</span>
<button className="rounded-full bg-white px-3 py-1 text-[#2b2135]" disabled={kv.checkin === todayStr}
onClick={() => { setKv.mutate({ key: "checkin", value: todayStr}); setKv.mutate({ key: "coins", value: String(coins + 10)});}}>
{kv.checkin === todayStr? "今日已签到": "每日签到 +10 币"}
</button>
</div>
<div className="mt-3 h-2.5 overflow-hidden rounded-full bg-white/30"><div className="h-full rounded-full bg-[#ffd23f]" style={{ width: `${Math.min(100, affection)}%`}} /></div>
</section>

{tab === "home" && (walk
? <WalkPage items={items} add={add} tog={tog} del={del} comp={comp} accent={accent} />
: <HomePage todaySched={todaySched} items={items} go={(t: string, s = "") => { setTab(t); setSub(s);}} pet={pet} accentText={accentText} />)}
{tab === "chat" && <ChatPage items={byKind("chat")} add={add} comp={comp} nick={nick} affection={affection} setKv={setKv} accent={accent} />}
{tab === "schedule" && <SchedulePage items={schedules} add={add} tog={tog} del={del} weekday={weekday} accent={accent} />}
{tab === "gacha" && <GachaPage items={byKind("gacha")} add={add} coins={coins} setKv={setKv} accent={accent} />}
{tab === "apps" && <AppsPage sub={sub} setSub={setSub} items={items} add={add} tog={tog} del={del} pet={pet} accent={accent} />}

{/* 设置 */}
<section className="mt-6 rounded-[24px] bg-white/80 p-4 shadow-sm">
<h2 className="font-black">我的资料与示例</h2>
<div className="mt-3 grid grid-cols-3 gap-2">
{([["nick", "你的昵称", nick], ["comp", "陪伴角色名", comp], ["pet", "宠物名字", pet]] as const).map(([k, label, val]) => (
<label key={k} className="text-xs font-bold text-[#8a7d95]">{label}
<input {...FIELDS.setKv.value} aria-label={label} defaultValue={kv[k]?? ""} placeholder={val} className="mt-1 w-full rounded-xl border border-[#f0dce6] px-2 py-2 text-sm text-[#2b2135]"
onBlur={e => setKv.mutate({ key: k, value: e.target.value.trim()})} />
</label>
))}
</div>
<div className="mt-3 flex flex-wrap gap-2">
<button className="rounded-full bg-[#f3e8ff] px-4 py-2 text-sm font-bold" onClick={() => samples.mutate()}>载入示例数据</button>
<button className="rounded-full bg-[#ffe4ec] px-4 py-2 text-sm font-bold text-[#c2437a]" onClick={() => clearSamples.mutate()}>一键清空示例</button>
</div>
<p className="mt-2 text-xs text-[#8a7d95]">示例都带标记，清空不影响你自己的记录。聊天回复在本地生成，不耗额度；陪伴角色为虚构。</p>
</section>
</main>

{/* 底栏 */}
<nav className="fixed inset-x-0 bottom-0 z-20 border-t border-black/5 bg-white/95 pb-safe backdrop-blur" aria-label="主导航">
<div className="mx-auto grid max-w-3xl grid-cols-5">
{([["home", walk? "🌿": "🏠", walk? "散步": "主页"], ["chat", "💬", "聊天"], ["schedule", "🗓️", "日程"], ["gacha", "🎰", "扭蛋"], ["apps", "🧩", "子应用"]] as const).map(([t, icon, label]) => (
<button key={t} aria-label={label} aria-current={tab === t} onClick={() => setTab(t)} className={`py-2 text-center ${tab === t? accentText: "text-[#8a7d95]"}`}>
<span className="block text-xl leading-6">{icon}</span><span className="text-xs font-bold">{label}</span>
</button>
))}
</div>
</nav>

{!kv.onboarded && (
<div className="fixed inset-0 z-30 grid place-items-center bg-black/45 p-4">
<div className="w-full max-w-md rounded-[28px] bg-white p-6 shadow-xl">
<p className="text-sm text-[#8a7d95]">欢迎来到</p>
<h2 className="mt-1 text-3xl font-black">双模式生活主页</h2>
<p className="mt-2 text-sm leading-6 text-[#6b5d78]">居家 / 散步双模式、辣妹游戏风聊天、每周日程、扭蛋，还有宠物、绘画、歌单、vlog、将棋子应用。先填你的信息，之后随时能改。</p>
{([["nick", "你的昵称", "例如：小林"], ["comp", "陪伴角色名", "例如：小暖"], ["pet", "宠物名字（没有可留空）", "例如：团团"]] as const).map(([k, label, ph]) => (
<label key={k} className="mt-3 block text-sm font-bold">{label}
<input {...FIELDS.setKv.value} aria-label={label} value={onboard[k]} placeholder={ph} onChange={e => setOnboard({...onboard, [k]: e.target.value})} className="mt-1 w-full rounded-2xl border border-[#f0dce6] px-3 py-2.5 font-normal" />
</label>
))}
<div className="mt-5 flex flex-wrap gap-2">
<button className="rounded-full bg-[#ff6b9d] px-5 py-2.5 font-bold text-white" onClick={() => {
setKv.mutate({ key: "nick", value: onboard.nick.trim()});
setKv.mutate({ key: "comp", value: onboard.comp.trim()});
setKv.mutate({ key: "pet", value: onboard.pet.trim()});
setKv.mutate({ key: "onboarded", value: "1"});
}}>保存并开始</button>
<button className="rounded-full border border-[#f0dce6] px-4 py-2.5 font-bold" onClick={() => { samples.mutate(); setKv.mutate({ key: "onboarded", value: "1"});}}>载入示例看看</button>
<button className="px-3 py-2.5 font-bold text-[#8a7d95]" onClick={() => setKv.mutate({ key: "onboarded", value: "1"})}>先逛逛，跳过</button>
</div>
</div>
</div>
)}
</div>
);
}

type Mut = { mutate: (v: never) => void};
function Section({ title, children, right}: { title: string; children: React.ReactNode; right?: React.ReactNode}) {
return <section className="mt-4 rounded-[24px] bg-white/85 p-4 shadow-sm"><div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-black">{title}</h2>{right}</div>{children}</section>;
}
function Empty({ text}: { text: string}) { return <p className="rounded-2xl border border-dashed border-[#e8d5e0] px-4 py-5 text-center text-sm text-[#8a7d95]">{text}</p>;}

function HomePage({ todaySched, items, go, pet, accentText}: { todaySched: Item[]; items: Item[]; go: (t: string, s?: string) => void; pet: string; accentText: string}) {
const widgets: [string, string, string, () => void][] = [
["💬", "和她聊天", "辣妹游戏风对话", () => go("chat")], ["🎰", "扭蛋机", "10 币抽一次", () => go("gacha")],
["🐾", `${pet}照料`, "喂食护理记录", () => go("apps", "pet")], ["🎨", "绘画辅助", "题材与配色", () => go("apps", "draw")],
["🎧", "歌单推荐", "按心情挑歌", () => go("apps", "song")], ["🎬", "vlog 清单", "拍摄不漏项", () => go("apps", "vlog")],
["♟️", "五五将棋", "和电脑对弈", () => go("apps", "shogi")], ["🗓️", "每周日程", "一周安排", () => go("schedule")],
];
return <>
<Section title="今日安排" right={<button className={`text-sm font-bold ${accentText}`} onClick={() => go("schedule")}>全部日程 →</button>}>
{todaySched.length === 0? <Empty text="今天还没有安排，去日程里加一条吧。" />:
<ul className="space-y-2">{todaySched.map(s => <li key={s.id} className="flex gap-3 rounded-2xl bg-[#fff5f7] px-3 py-2.5"><b className="text-[#e14b82]">{s.extra.split("|")[1] || "--:--"}</b><span className={s.done? "line-through opacity-50": ""}>{s.title}</span></li>)}</ul>}
</Section>
<div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
{widgets.map(([icon, title, desc, fn]) => (
<button key={title} onClick={fn} className="rounded-[24px] bg-white/85 p-4 text-left shadow-sm active:scale-[.98]">
<span className="text-3xl">{icon}</span><span className="mt-2 block font-black">{title}</span><span className="text-xs text-[#8a7d95]">{desc}</span>
</button>
))}
</div>
<Section title="最近动态">
{items.filter(i => ["pet", "walklog", "gacha"].includes(i.kind)).slice(0, 5).length === 0? <Empty text="还没有动态，抽个扭蛋或记一次宠物照料吧。" />:
<ul className="space-y-2 text-sm">{items.filter(i => ["pet", "walklog", "gacha"].includes(i.kind)).slice(0, 5).map(i => <li key={i.id} className="rounded-2xl bg-[#fff5f7] px-3 py-2.5">{i.kind === "gacha"? "🎰": i.kind === "pet"? "🐾": "🌿"} {i.title}{i.body? ` · ${i.body}`: ""}</li>)}</ul>}
</Section>
</>;
}

function WalkPage({ items, add, tog, del, comp, accent}: { items: Item[]; add: Mut; tog: Mut; del: Mut; comp: string; accent: string}) {
const [phrase, setPhrase] = useState(pick(PHRASES)); const [steps, setSteps] = useState(""); const [note, setNote] = useState("");
const [sec, setSec] = useState(0); const [running, setRunning] = useState(false);
useEffect(() => { if (!running) return; const t = setInterval(() => setSec(s => s + 1), 1000); return () => clearInterval(t);}, [running]);
const outing = items.filter(i => i.kind === "outing"); const logs = items.filter(i => i.kind === "walklog");
const mm = String(Math.floor(sec / 60)).padStart(2, "0"); const ss = String(sec % 60).padStart(2, "0");
return <>
<Section title={`🌿 ${comp}陪你出门`}>
<p className="rounded-2xl bg-[#eefaf5] px-4 py-3 font-bold text-[#178a7d]">「{phrase}」</p>
<div className="mt-3 flex items-center gap-3">
<span className="text-4xl font-black tabular-nums">{mm}:{ss}</span>
<button className={`rounded-full px-5 py-2.5 font-bold text-white ${accent}`} onClick={() => setRunning(!running)}>{running? "暂停": sec? "继续走": "开始散步"}</button>
<button className="rounded-full bg-[#e6f4f0] px-4 py-2.5 font-bold" onClick={() => setPhrase(pick(PHRASES))}>换一句</button>
</div>
</Section>
<Section title="出门检查">
{outing.length === 0? <div className="flex flex-wrap gap-2">{["钥匙", "手机", "水杯", "纸巾", "耳机", "垃圾袋"].map(t =>
<button key={t} className="rounded-full bg-[#e6f4f0] px-4 py-2 font-bold" onClick={() => add.mutate({ kind: "outing", title: t} as never)}>+ {t}</button>)}</div>:
<ul className="space-y-2">{outing.map(i => <li key={i.id} className="flex items-center gap-2 rounded-2xl bg-[#eefaf5] px-3 py-2">
<input type="checkbox" aria-label={`带好${i.title}`} checked={i.done} onChange={() => tog.mutate({ id: i.id, done:!i.done} as never)} className="h-5 w-5 accent-[#2bb3a3]" />
<span className={`flex-1 ${i.done? "line-through opacity-50": ""}`}>{i.title}</span>
<button aria-label={`删除${i.title}`} className="text-[#b0a3ba]" onClick={() => del.mutate(i.id as never)}>✕</button></li>)}</ul>}
</Section>
<Section title="记录这次散步">
<div className="flex gap-2">
<input {...FIELDS.addItem.extra} aria-label="步数" inputMode="numeric" value={steps} onChange={e => setSteps(e.target.value)} placeholder="步数" className="w-28 rounded-2xl border border-[#d8ece6] px-3 py-2.5" />
<input {...FIELDS.addItem.title} aria-label="散步见闻" value={note} onChange={e => setNote(e.target.value)} placeholder="路上看到什么？" className="flex-1 rounded-2xl border border-[#d8ece6] px-3 py-2.5" />
<button className={`rounded-2xl px-4 font-bold text-white ${accent}`} onClick={() => { if (!note.trim() &&!steps) return; add.mutate({ kind: "walklog", title: note.trim() || "散步一次", body: `${mm}:${ss}`, extra: steps} as never); setNote(""); setSteps("");}}>保存</button>
</div>
<ul className="mt-3 space-y-2 text-sm">{logs.slice(0, 8).map(l => <li key={l.id} className="flex gap-2 rounded-2xl bg-[#eefaf5] px-3 py-2.5"><span className="flex-1">🌿 {l.title}</span><span className="text-[#8a7d95]">{l.extra? `${l.extra} 步`: ""} {l.body}</span>
<button aria-label="删除散步记录" className="text-[#b0a3ba]" onClick={() => del.mutate(l.id as never)}>✕</button></li>)}</ul>
</Section>
</>;
}

function ChatPage({ items, add, comp, nick, affection, setKv, accent}: { items: Item[]; add: Mut; comp: string; nick: string; affection: number; setKv: Mut; accent: string}) {
const [text, setText] = useState(""); const [hint, setHint] = useState(""); const msgs = [...items].reverse();
const reply = (t: string) => { for (const [keys, rs] of REPLIES) if (keys.some(k => t.includes(k))) return pick(rs); return pick(GENERIC);};
const send = (t: string) => { if (!t.trim()) { setHint("先写一句话再发送哦"); return; } setHint(""); add.mutate({ kind: "chat", title: t.trim(), extra: "me"} as never);
setTimeout(() => add.mutate({ kind: "chat", title: reply(t), extra: "her"} as never), 450); setText("");};
return <Section title={`💬 和${comp}聊天`}>
<div className="max-h-[46vh] space-y-2.5 overflow-y-auto pr-1">
{msgs.length === 0 && <p className="rounded-2xl bg-[#fff5f7] px-4 py-3 text-sm">🎀 {comp}：{nick}你来啦！今天过得怎么样？跟我说说嘛～</p>}
{msgs.map(m => m.extra === "me"
? <p key={m.id} className="ml-auto w-fit max-w-[85%] rounded-[20px] rounded-br-md bg-[#7c5cff] px-4 py-2.5 text-white">{m.title}</p>
: <p key={m.id} className="w-fit max-w-[85%] rounded-[20px] rounded-bl-md bg-[#fff0f5] px-4 py-2.5">🎀 {m.title}</p>)}
</div>
<div className="mt-3 flex flex-wrap gap-2">
{["今天好累", "有好事发生！", "想出门散步", "夸夸我"].map(c => <button key={c} className="rounded-full bg-[#f3e8ff] px-3.5 py-2 text-sm font-bold"
onClick={() => { send(c); setKv.mutate({ key: "affection", value: String(Math.min(100, affection + 1))} as never);}}>{c}</button>)}
</div>
<form className="mt-3 flex gap-2" onSubmit={e => { e.preventDefault(); send(text);}}>
<input {...FIELDS.addItem.title} aria-label="聊天输入" value={text} onChange={e => setText(e.target.value)} placeholder={`对${comp}说点什么…`} className="flex-1 rounded-2xl border border-[#f0dce6] px-3 py-2.5" />
<button className={`rounded-2xl px-5 font-bold text-white ${accent}`}>发送</button>{hint && <span role="alert" className="self-center text-sm text-[#c2437a]">{hint}</span>}
</form>
</Section>;
}

function SchedulePage({ items, add, tog, del, weekday, accent}: { items: Item[]; add: Mut; tog: Mut; del: Mut; weekday: number; accent: string}) {
const [err, setErr] = useState(""); const [day, setDay] = useState(weekday); const [time, setTime] = useState("10:00"); const [title, setTitle] = useState("");
return <Section title="🗓️ 每周日程">
<form className="flex flex-wrap gap-2" onSubmit={e => { e.preventDefault(); if (!title.trim()) { setErr("先写日程内容"); return; } setErr(""); add.mutate({ kind: "schedule", title: title.trim(), extra: `${day}|${time}`} as never); setTitle("");}}>
<select aria-label="星期" value={day} onChange={e => setDay(Number(e.target.value))} className="rounded-2xl border border-[#f0dce6] px-3 py-2.5">{DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}</select>
<input aria-label="时间" type="time" value={time} onChange={e => setTime(e.target.value)} className="rounded-2xl border border-[#f0dce6] px-3 py-2.5" />
<input {...FIELDS.addItem.title} aria-label="日程内容" value={title} onChange={e => setTitle(e.target.value)} placeholder="要做什么？" className="min-w-36 flex-1 rounded-2xl border border-[#f0dce6] px-3 py-2.5" />
<button className={`rounded-2xl px-5 font-bold text-white ${accent}`}>添加</button>{err && <span role="alert" className="self-center text-sm text-[#c2437a]">{err}</span>}</form>
<div className="mt-4 space-y-3">
{DAYS.map((d, i) => { const list = items.filter(s => parseInt(s.extra.split("|")[0] || "-1", 10) === i).sort((a, b) => a.extra.localeCompare(b.extra));
return <div key={d} className={`rounded-2xl p-3 ${i === weekday? "bg-[#fff0f5] ring-2 ring-[#ff6b9d]/40": "bg-[#faf6f9]"}`}>
<b>{d}{i === weekday? " · 今天": ""}</b>
{list.length === 0? <p className="mt-1 text-sm text-[#b0a3ba]">空着</p>: <ul className="mt-1.5 space-y-1.5">{list.map(s =>
<li key={s.id} className="flex items-center gap-2 text-sm">
<input type="checkbox" aria-label={`完成${s.title}`} checked={s.done} onChange={() => tog.mutate({ id: s.id, done:!s.done} as never)} className="h-5 w-5 accent-[#ff6b9d]" />
<b className="text-[#e14b82]">{s.extra.split("|")[1]}</b><span className={`flex-1 ${s.done? "line-through opacity-50": ""}`}>{s.title}{s.body? ` · ${s.body}`: ""}</span>
<button aria-label={`删除${s.title}`} className="text-[#b0a3ba]" onClick={() => del.mutate(s.id as never)}>✕</button></li>)}</ul>}
</div>;})}
</div>
</Section>;
}

function GachaPage({ items, add, coins, setKv, accent}: { items: Item[]; add: Mut; coins: number; setKv: Mut; accent: string}) {
const [result, setResult] = useState<[string, string, string] | null>(null); const [rolling, setRolling] = useState(false);
const pull = () => { if (coins < 10 || rolling) return; setRolling(true); setResult(null);
setKv.mutate({ key: "coins", value: String(coins - 10)} as never);
const r = Math.random(); const pool = GACHA.filter(g => r < 0.03? g[1] === "SSR": r < 0.18? g[1] === "SR": r < 0.5? g[1] === "R": g[1] === "N");
const got = pick(pool.length? pool: GACHA);
setTimeout(() => { setResult(got); setRolling(false); add.mutate({ kind: "gacha", title: `${got[2]} ${got[0]}`, extra: got[1]} as never);}, 700);};
const counts = useMemo(() => { const m = new Map<string, number>(); items.forEach(i => m.set(i.title, (m.get(i.title)?? 0) + 1)); return [...m.entries()];}, [items]);
return <Section title="🎰 扭蛋机">
<div className="rounded-[24px] bg-gradient-to-b from-[#ffe4ec] to-[#fff5f7] p-5 text-center">
<div className={`text-7xl ${rolling? "animate-bounce": ""}`}>{result? result[2]: "🎰"}</div>
<p className="mt-2 min-h-7 font-black">{rolling? "咕噜咕噜…": result? `${result[1]} · ${result[0]}！`: `扭蛋币 ${coins} 枚，每日签到 +10`}</p>
<button disabled={coins < 10 || rolling} onClick={pull} className={`mt-2 rounded-full px-7 py-3 font-black text-white disabled:opacity-40 ${accent}`}>{coins < 10? "币不够，明天签到再来": "扭一次（10 币）"}</button>
<p className="mt-2 text-xs text-[#8a7d95]">概率：N 50% · R 32% · SR 15% · SSR 3%</p>
</div>
<h3 className="mt-4 font-black">收藏柜（{counts.length}/{GACHA.length} 种 · 共 {items.length} 个）</h3>
{counts.length === 0? <Empty text="收藏柜还空着，扭第一颗吧。" />:
<div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">{counts.map(([t, n]) => <div key={t} className="rounded-2xl bg-[#fff5f7] px-2 py-3 text-center text-sm font-bold">{t}{n > 1? ` ×${n}`: ""}</div>)}</div>}
</Section>;
}

function AppsPage({ sub, setSub, items, add, tog, del, pet, accent}: { sub: string; setSub: (s: string) => void; items: Item[]; add: Mut; tog: Mut; del: Mut; pet: string; accent: string}) {
const apps: [string, string, string][] = [["pet", "🐾", `${pet}照料`], ["draw", "🎨", "绘画辅助"], ["song", "🎧", "歌单推荐"], ["vlog", "🎬", "vlog 清单"], ["shogi", "♟️", "五五将棋"]];
return <>
<div className="mt-4 grid grid-cols-5 gap-2">
{apps.map(([k, icon, label]) => <button key={k} aria-label={label} onClick={() => setSub(sub === k? "": k)}
className={`rounded-[20px] py-3 text-center shadow-sm ${sub === k? "bg-[#7c5cff] text-white": "bg-white/85"}`}>
<span className="block text-2xl">{icon}</span><span className="text-[11px] font-bold">{label}</span></button>)}
</div>
{!sub && <Section title="🧩 子应用区"><Empty text="点上面任意一个小应用打开它。" /></Section>}
{sub === "pet" && <RecordApp title={`🐾 ${pet}照料记录`} kind="pet" items={items} add={add} del={del} accent={accent} tags={["喂食", "遛弯", "护理", "健康", "玩耍"]} ph="记一笔，如：晚饭吃光光" />}
{sub === "song" && <SongApp items={items} add={add} del={del} accent={accent} />}
{sub === "vlog" && <CheckApp title="🎬 vlog 拍摄清单" kind="vlog" items={items} add={add} tog={tog} del={del} accent={accent} presets={["拍开场空镜", "录旁白", "补拍特写", "拍结尾", "备份素材", "写标题文案"]} ph="加一个拍摄项" />}
{sub === "draw" && <DrawApp accent={accent} />}
{sub === "shogi" && <ShogiApp accent={accent} />}
</>;
}

function RecordApp({ title, kind, items, add, del, accent, tags, ph}: { title: string; kind: string; items: Item[]; add: Mut; del: Mut; accent: string; tags: string[]; ph: string}) {
const [err, setErr] = useState(""); const [tag, setTag] = useState(tags[0]?? ""); const [text, setText] = useState(""); const list = items.filter(i => i.kind === kind);
return <Section title={title}>
<div className="flex flex-wrap gap-2">{tags.map(t => <button key={t} onClick={() => setTag(t)} className={`rounded-full px-3.5 py-1.5 text-sm font-bold ${tag === t? "bg-[#7c5cff] text-white": "bg-[#f3e8ff]"}`}>{t}</button>)}</div>
<form className="mt-3 flex gap-2" onSubmit={e => { e.preventDefault(); if (!text.trim()) { setErr("先写点内容再保存"); return; } setErr(""); add.mutate({ kind, title: text.trim(), extra: tag} as never); setText("");}}>
<input {...FIELDS.addItem.title} aria-label={ph} value={text} onChange={e => setText(e.target.value)} placeholder={ph} className="flex-1 rounded-2xl border border-[#f0dce6] px-3 py-2.5" />
<button className={`rounded-2xl px-5 font-bold text-white ${accent}`}>记录</button>{err && <span role="alert" className="self-center text-sm text-[#c2437a]">{err}</span>}</form>
<ul className="mt-3 space-y-2 text-sm">{list.slice(0, 20).map(i => <li key={i.id} className="flex gap-2 rounded-2xl bg-[#faf6f9] px-3 py-2.5">
<span className="rounded-full bg-[#f3e8ff] px-2 py-0.5 text-xs font-bold">{i.extra}</span><span className="flex-1">{i.title}{i.body? ` · ${i.body}`: ""}</span>
<span className="text-xs text-[#b0a3ba]">{new Date(i.createdAt).toLocaleDateString()}</span>
<button aria-label="删除记录" className="text-[#b0a3ba]" onClick={() => del.mutate(i.id as never)}>✕</button></li>)}</ul>
{list.length === 0 && <Empty text="还没有记录，记第一笔吧。" />}
</Section>;
}

function CheckApp({ title, kind, items, add, tog, del, accent, presets, ph}: { title: string; kind: string; items: Item[]; add: Mut; tog: Mut; del: Mut; accent: string; presets: string[]; ph: string}) {
const [text, setText] = useState(""); const [err, setErr] = useState(""); const list = items.filter(i => i.kind === kind);
const doneN = list.filter(i => i.done).length;
return <Section title={title} right={list.length? <span className="text-sm font-bold text-[#8a7d95]">{doneN}/{list.length}</span>: undefined}>
{list.length > 0 && <div className="mb-3 h-2.5 overflow-hidden rounded-full bg-[#f3e8ff]"><div className="h-full bg-[#7c5cff] transition-all" style={{ width: `${list.length? doneN / list.length * 100: 0}%`}} /></div>}
<div className="flex flex-wrap gap-2">{presets.filter(p =>!list.some(i => i.title.includes(p))).map(p =>
<button key={p} className="rounded-full bg-[#f3e8ff] px-3.5 py-1.5 text-sm font-bold" onClick={() => add.mutate({ kind, title: p} as never)}>+ {p}</button>)}</div>
<form className="mt-3 flex gap-2" onSubmit={e => { e.preventDefault(); if (!text.trim()) { setErr("先写点内容再保存"); return; } setErr(""); add.mutate({ kind, title: text.trim()} as never); setText("");}}>
<input {...FIELDS.addItem.title} aria-label={ph} value={text} onChange={e => setText(e.target.value)} placeholder={ph} className="flex-1 rounded-2xl border border-[#f0dce6] px-3 py-2.5" />
<button className={`rounded-2xl px-5 font-bold text-white ${accent}`}>添加</button>{err && <span role="alert" className="self-center text-sm text-[#c2437a]">{err}</span>}</form>
<ul className="mt-3 space-y-2">{list.map(i => <li key={i.id} className="flex items-center gap-2 rounded-2xl bg-[#faf6f9] px-3 py-2.5">
<input type="checkbox" aria-label={`完成${i.title}`} checked={i.done} onChange={() => tog.mutate({ id: i.id, done:!i.done} as never)} className="h-5 w-5 accent-[#7c5cff]" />
<span className={`flex-1 ${i.done? "line-through opacity-50": ""}`}>{i.title}</span>
<button aria-label={`删除${i.title}`} className="text-[#b0a3ba]" onClick={() => del.mutate(i.id as never)}>✕</button></li>)}</ul>
</Section>;
}

const MOODS: [string, string][] = [["散步", "City Pop / 轻快独立流行，步频跟着鼓点走"], ["专注", "Lo-fi / 纯钢琴 / 环境音，音量压低当背景"], ["开心", "Funk / 迪斯科 / 元气女团歌，边听边晃"], ["放松", "爵士小品 / 民谣 / 雨声白噪音"], ["运动", "EDM / 摇滚 / 高 BPM 舞曲冲起来"], ["睡前", "舒缓弦乐 / 冥想音景，定时关闭"]];
function SongApp({ items, add, del, accent}: { items: Item[]; add: Mut; del: Mut; accent: string}) {
const [err, setErr] = useState(""); const [mood, setMood] = useState("散步"); const [text, setText] = useState(""); const list = items.filter(i => i.kind === "song");
return <Section title="🎧 歌单推荐">
<div className="flex flex-wrap gap-2">{MOODS.map(([m]) => <button key={m} onClick={() => setMood(m)} className={`rounded-full px-4 py-2 font-bold ${mood === m? "bg-[#7c5cff] text-white": "bg-[#f3e8ff]"}`}>{m}</button>)}</div>
<p className="mt-3 rounded-2xl bg-[#faf6f9] px-4 py-3 font-bold">🎵 {mood}时听：{MOODS.find(m => m[0] === mood)?.[1]}</p>
<form className="mt-3 flex gap-2" onSubmit={e => { e.preventDefault(); if (!text.trim()) { setErr("先写点内容再保存"); return; } setErr(""); add.mutate({ kind: "song", title: text.trim(), extra: mood} as never); setText("");}}>
<input {...FIELDS.addItem.title} aria-label="收藏歌单" value={text} onChange={e => setText(e.target.value)} placeholder="收藏一个歌单名 / 歌曲" className="flex-1 rounded-2xl border border-[#f0dce6] px-3 py-2.5" />
<button className={`rounded-2xl px-5 font-bold text-white ${accent}`}>收藏</button>{err && <span role="alert" className="self-center text-sm text-[#c2437a]">{err}</span>}</form>
<ul className="mt-3 space-y-2 text-sm">{list.map(i => <li key={i.id} className="flex gap-2 rounded-2xl bg-[#faf6f9] px-3 py-2.5">
<span className="rounded-full bg-[#f3e8ff] px-2 py-0.5 text-xs font-bold">{i.extra}</span><span className="flex-1">{i.title}{i.body? ` · ${i.body}`: ""}</span>
<button aria-label="删除歌单" className="text-[#b0a3ba]" onClick={() => del.mutate(i.id as never)}>✕</button></li>)}</ul>
</Section>;
}

function DrawApp({ accent}: { accent: string}) {
const subjects = ["窗边的猫", "雨后街道", "海边少女", "森林小屋", "夜市摊位", "云端列车", "花店一角", "星空露营"];
const styles = ["水彩晕染", "像素风", "扁平插画", "线稿淡彩", "厚涂", "拼贴风"];
const [idea, setIdea] = useState(""); const [palette, setPalette] = useState<string[]>([]);
const [mins, setMins] = useState(25); const [left, setLeft] = useState(0); const timer = useRef<ReturnType<typeof setInterval> | null>(null);
const roll = () => { setIdea(`${pick(subjects)} · ${pick(styles)}`);
const base = Math.floor(Math.random() * 360);
setPalette([0, 40, 90, 180, 300].map(o => `hsl(${(base + o) % 360} 75% ${55 + Math.floor(Math.random() * 20)}%)`));};
const start = () => { if (timer.current) clearInterval(timer.current); setLeft(mins * 60);
timer.current = setInterval(() => setLeft(l => { if (l <= 1 && timer.current) clearInterval(timer.current); return Math.max(0, l - 1);}), 1000);};
return <Section title="🎨 绘画辅助">
<button className={`rounded-full px-6 py-3 font-black text-white ${accent}`} onClick={roll}>🎲 摇一个题材 + 配色</button>
{idea && <><p className="mt-3 text-lg font-black">{idea}</p>
<div className="mt-2 flex overflow-hidden rounded-2xl">{palette.map((c, i) => <div key={i} className="h-14 flex-1" style={{ background: c}} title={c} />)}</div></>}
<div className="mt-4 flex flex-wrap items-center gap-2">
<span className="font-bold">专注计时</span>
{[10, 25, 45].map(m => <button key={m} onClick={() => setMins(m)} className={`rounded-full px-3.5 py-1.5 font-bold ${mins === m? "bg-[#7c5cff] text-white": "bg-[#f3e8ff]"}`}>{m} 分钟</button>)}
<button className="rounded-full bg-[#2b2135] px-5 py-2 font-bold text-white" onClick={start}>开始</button>
{left > 0 && <span className="text-xl font-black tabular-nums">{String(Math.floor(left / 60)).padStart(2, "0")}:{String(left % 60).padStart(2, "0")}</span>}
{left === 0 && idea && <span className="text-sm text-[#8a7d95]">画完记得存图哦</span>}
</div>
</Section>;
}

/* 五五将棋（简化：无升变无打入，吃掉对方王获胜） */
type Piece = { t: string; mine: boolean} | null;
const INIT = (): Piece[][] => [
[{ t: "飛", mine: false}, { t: "角", mine: false}, { t: "王", mine: false}, { t: "金", mine: false}, { t: "銀", mine: false}],
[null, null, { t: "歩", mine: false}, null, null],
[null, null, null, null, null],
[null, null, { t: "歩", mine: true}, null, null],
[{ t: "銀", mine: true}, { t: "金", mine: true}, { t: "王", mine: true}, { t: "角", mine: true}, { t: "飛", mine: true}],
];
function moves(b: Piece[][], r: number, c: number): [number, number][] {
const p = b[r]?.[c]; if (!p) return []; const pt: string = p.t; const f = p.mine? -1: 1; const out: [number, number][] = [];
const step = (dr: number, dc: number) => { const nr = r + dr, nc = c + dc; if (nr >= 0 && nr < 5 && nc >= 0 && nc < 5 && b[nr]?.[nc]?.mine!== p.mine) out.push([nr, nc]);};
const slide = (dr: number, dc: number) => { let nr = r + dr, nc = c + dc; while (nr >= 0 && nr < 5 && nc >= 0 && nc < 5) { if (b[nr]?.[nc]?.mine === p.mine) break; out.push([nr, nc]); if (b[nr]?.[nc]) break; nr += dr; nc += dc;}};
if (pt === "王") { for (const dr of [-1, 0, 1]) for (const dc of [-1, 0, 1]) if (dr || dc) step(dr, dc); }
else if (pt === "金") { step(f, -1); step(f, 0); step(f, 1); step(0, -1); step(0, 1); step(-f, 0);}
else if (pt === "銀") { step(f, -1); step(f, 0); step(f, 1); step(-f, -1); step(-f, 1);}
else if (pt === "歩") step(f, 0);
else if (pt === "飛") { slide(1, 0); slide(-1, 0); slide(0, 1); slide(0, -1);}
else if (pt === "角") { slide(1, 1); slide(1, -1); slide(-1, 1); slide(-1, -1);}
return out;
}
function ShogiApp({ accent}: { accent: string}) {
const [board, setBoard] = useState<Piece[][]>(INIT); const [sel, setSel] = useState<[number, number] | null>(null);
const [msg, setMsg] = useState("点你的棋子（下方），再点高亮格移动。吃掉对方「王」获胜。");
const legal = sel? moves(board, sel[0], sel[1]): [];
const click = (r: number, c: number) => {
if (msg.startsWith("🎉") || msg.startsWith("😢")) return;
if (sel && legal.some(([lr, lc]) => lr === r && lc === c)) {
const nb = board.map(row => [...row]); const captured = nb[r]?.[c];
nb[r]![c] = nb[sel[0]]![sel[1]]?? null; nb[sel[0]]![sel[1]] = null; setSel(null);
if (captured?.t === "王") { setBoard(nb); setMsg("🎉 你吃掉了对方的王，获胜！"); return;}
// 电脑一步：优先吃子
const options: [number, number, number, number][] = [];
nb.forEach((row, rr) => row.forEach((p, cc) => { if (p &&!p.mine) moves(nb, rr, cc).forEach(([tr, tc]) => options.push([rr, cc, tr, tc]));}));
if (options.length) { const eats = options.filter(([,, tr, tc]) => nb[tr]?.[tc]); const [fr, fc, tr, tc] = pick(eats.length? eats: options);
const cap2 = nb[tr]?.[tc]; nb[tr]![tc] = nb[fr]![fc]?? null; nb[fr]![fc] = null;
if (cap2?.t === "王") { setBoard(nb); setMsg("😢 你的王被吃掉了，输了。再来一局？"); return;}}
setBoard(nb); setMsg("电脑走完了，轮到你。"); return;
}
if (board[r]?.[c]?.mine) setSel([r, c]); else setSel(null);
};
return <Section title="♟️ 五五将棋">
<p className="mb-3 text-sm font-bold text-[#6b5d78]">{msg}</p>
<div className="mx-auto grid w-full max-w-sm grid-cols-5 gap-1.5">
{board.map((row, r) => row.map((p, c) => {
const hl = legal.some(([lr, lc]) => lr === r && lc === c); const isSel = sel?.[0] === r && sel[1] === c;
return <button key={`${r}-${c}`} aria-label={`${r + 1}行${c + 1}列${p? p.t: "空"}`} onClick={() => click(r, c)}
className={`aspect-square rounded-xl text-2xl font-black ${isSel? "bg-[#ffd23f]": hl? "bg-[#c8f2e4] ring-2 ring-[#2bb3a3]": "bg-[#f7e8c9]"} ${p? (p.mine? "text-[#c2437a]": "rotate-180 text-[#3a5a8c]"): ""}`}>{p?.t?? (hl? "·": "")}</button>;
}))}
</div>
<button className={`mt-4 rounded-full px-6 py-2.5 font-bold text-white ${accent}`} onClick={() => { setBoard(INIT()); setSel(null); setMsg("新对局开始，点你的棋子移动。");}}>重新开局</button>
<p className="mt-2 text-xs text-[#8a7d95]">简化规则：无升变、无打入；歩直进，銀斜进，金六方，飛直滑，角斜滑，王八方。</p>
</Section>;
}
