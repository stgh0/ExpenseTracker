import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, decimal, date } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Categories for classifying expenses (managed on the Settings page).
 */
export const categories = mysqlTable("categories", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 64 }).notNull().unique(),
  /** "expense" categories appear for debits, "income" categories appear for credits. Defaults to expense for backward compatibility. */
  type: mysqlEnum("type", ["expense", "income"]).default("expense").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Category = typeof categories.$inferSelect;
export type InsertCategory = typeof categories.$inferInsert;

/**
 * Expenses table: amount, category reference, description, and date.
 * Amount stored as decimal(12,2); date stored as a DATE column so the ledger
 * can be sorted and filtered by calendar day like a real passbook.
 */
export const expenses = mysqlTable("expenses", {
  id: int("id").autoincrement().primaryKey(),
  amount: decimal("amount", { precision: 12, scale: 2 }).notNull(),
  /** "debit" (expense) or "credit" (income). Defaults to debit for backward compatibility. */
  type: mysqlEnum("type", ["debit", "credit"]).default("debit").notNull(),
  categoryId: int("categoryId").notNull(),
  description: varchar("description", { length: 255 }).notNull().default(""),
  notes: text("notes"),
  paymentMethod: mysqlEnum("paymentMethod", ["cash", "card", "upi", "bank_transfer", "other"]).default("cash").notNull(),
  date: date("date").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Expense = typeof expenses.$inferSelect;
export type InsertExpense = typeof expenses.$inferInsert;
