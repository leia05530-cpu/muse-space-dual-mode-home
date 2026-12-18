import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { asc, desc, eq } from "drizzle-orm";
import * as schema from "./schema";

const item = z.object({ id: z.number(), kind: z.string(), title: z.string(), body: z.string(), extra: z.string(), done: z.boolean(), sample: z.boolean(), createdAt: z.string()});
const stateRes = z.object({ kv: z.record(z.string(), z.string()), items: z.array(item)});
async function state(ctx: Ctx): Promise<z.infer<typeof stateRes>> {
const db = ctx.db<typeof schema>();
const ks = await db.select().from(schema.kv);
const rows = await db.select().from(schema.items).orderBy(desc(schema.items.id)).limit(600);
return { kv: Object.fromEntries(ks.map(k => [k.key, k.value])), items: rows.map(r => ({ id: r.id, kind: r.kind, title: r.title, body: r.body, extra: r.extra, done:!!r.done, sample:!!r.sample, createdAt: r.createdAt.toISOString()}))};
}
const ok = z.object({ ok: z.boolean()});
export const Actions = {
getState: defineAction({ description: "读取主页全部状态：资料、模式、日程、聊天、扭蛋与子应用记录。", request: z.object({}), response: stateRes, handler: (ctx) => state(ctx)}),
setKv: defineAction({ description: "保存一个设置项（资料、模式、金币、好感度等）。", request: z.object({ key: z.string().min(1).max(60), value: z.string().max(4000)}), response: ok,
async handler(ctx, a) { const db = ctx.db<typeof schema>(); await db.insert(schema.kv).values({ key: a.key, value: a.value}).onConflictDoUpdate({ target: schema.kv.key, set: { value: a.value}}); ctx.invalidateQueries(); return { ok: true};}}),
addItem: defineAction({ description: "新增一条记录（日程/聊天/宠物/歌单/清单/散步日志等）。", request: z.object({ kind: z.string().min(1).max(30), title: z.string().trim().min(1).max(300), body: z.string().max(2000).default(""), extra: z.string().max(500).default("")}), response: z.object({ id: z.number()}),
async handler(ctx, a) { const db = ctx.db<typeof schema>(); const [r] = await db.insert(schema.items).values({ kind: a.kind, title: a.title, body: a.body, extra: a.extra}).returning(); ctx.invalidateQueries(); return { id: r?.id?? 0};}}),
toggleItem: defineAction({ description: "切换一条记录的完成状态。", request: z.object({ id: z.number(), done: z.boolean()}), response: ok,
async handler(ctx, a) { const db = ctx.db<typeof schema>(); await db.update(schema.items).set({ done: a.done? 1: 0}).where(eq(schema.items.id, a.id)); ctx.invalidateQueries(); return { ok: true};}}),
deleteItem: defineAction({ description: "删除一条记录。", request: z.object({ id: z.number()}), response: ok,
async handler(ctx, a) { const db = ctx.db<typeof schema>(); await db.delete(schema.items).where(eq(schema.items.id, a.id)); ctx.invalidateQueries(); return { ok: true};}}),
loadSamples: defineAction({ description: "载入带标记的示例数据，可一键清空。", request: z.object({}), response: ok,
async handler(ctx) { const db = ctx.db<typeof schema>();
const rows: [string, string, string, string][] = [
["schedule", "和朋友喝下午茶", "带上新买的贴纸本", "6|15:00"], ["schedule", "整理衣柜", "把夏装收起来", "0|10:00"], ["schedule", "线上课程", "提前准备笔记本", "2|19:30"],
["pet", "喂食", "猫粮一小碗，吃得很香", "喂食"], ["pet", "梳毛 10 分钟", "掉毛季多梳梳", "护理"],
["song", "City Pop 歌单", "散步时听，节奏轻快", "散步"], ["song", "Lo-fi 钢琴", "画画时当背景", "专注"],
["vlog", "拍开场空镜", "窗边自然光", ""], ["vlog", "录旁白", "安静时段录", ""], ["walklog", "河边散步", "看到晚霞，拍了三张", "3200"],
];
for (const [kind, title, body, extra] of rows) await db.insert(schema.items).values({ kind, title, body, extra, sample: 1});
ctx.invalidateQueries(); return { ok: true};}}),
clearSamples: defineAction({ description: "清空全部示例数据，不影响用户自己的记录。", request: z.object({}), response: ok,
async handler(ctx) { const db = ctx.db<typeof schema>(); await db.delete(schema.items).where(eq(schema.items.sample, 1)); ctx.invalidateQueries(); return { ok: true};}}),
} satisfies ActionsModule;
export { asc};
