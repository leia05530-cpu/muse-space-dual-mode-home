import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
export const kv = sqliteTable("kv", { key: text("key").primaryKey(), value: text("value").notNull() });
export const items = sqliteTable("items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  kind: text("kind").notNull(), title: text("title").notNull(),
  body: text("body").notNull().default(""), extra: text("extra").notNull().default(""),
  done: integer("done").notNull().default(0), sample: integer("sample").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});
