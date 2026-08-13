import { and, desc, eq, gte, lte, asc, sum, sql, count } from "drizzle-orm";

import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, InsertExpense, InsertCategory, users, expenses, categories } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// ---------------------------------------------------------------------------
// Expense & category queries
// ---------------------------------------------------------------------------

export async function listCategories() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(categories).orderBy(asc(categories.id));
}

export async function createCategory(input: InsertCategory) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(categories).values(input);
  return listCategories();
}

export async function updateCategory(id: number, input: { name?: string; type?: "expense" | "income" }) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(categories).set(input).where(eq(categories.id, id));
  return listCategories();
}

export async function listCategoriesByType(type: "expense" | "income") {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(categories).where(eq(categories.type, type)).orderBy(asc(categories.id));
}

export async function deleteCategory(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const db2 = await getDb();
  if (!db2) throw new Error("Database not available");
  await db2.delete(expenses).where(eq(expenses.categoryId, id));
  await db.delete(categories).where(eq(categories.id, id));
  return listCategories();
}

export async function listExpenses(params: {
  categoryId?: number | null;
  fromDate?: string | null;
  toDate?: string | null;
  type?: "debit" | "credit" | null;
  paymentMethod?: string | null;
  search?: string | null;
  limit?: number;
}) {
  const db = await getDb();
  if (!db) return [];
  const whereClauses = [
    params.categoryId ? eq(expenses.categoryId, params.categoryId) : undefined,
    params.fromDate ? gte(expenses.date, new Date(params.fromDate)) : undefined,
    params.toDate ? lte(expenses.date, new Date(params.toDate)) : undefined,
    params.type ? eq(expenses.type, params.type) : undefined,
    params.paymentMethod
      ? eq(expenses.paymentMethod, params.paymentMethod as "cash" | "card" | "upi" | "bank_transfer" | "other")
      : undefined,
    params.search
      ? sql`(${expenses.description} LIKE ${`%${params.search}%`} OR ${expenses.notes} LIKE ${`%${params.search}%`})`
      : undefined,
  ].filter((c): c is Exclude<typeof c, undefined> => c !== undefined);

  const q = db
    .select({
      id: expenses.id,
      amount: expenses.amount,
      type: expenses.type,
      categoryId: expenses.categoryId,
      description: expenses.description,
      notes: expenses.notes,
      paymentMethod: expenses.paymentMethod,
      date: expenses.date,
      categoryName: categories.name,
    })
    .from(expenses)
    .innerJoin(categories, eq(expenses.categoryId, categories.id));

  const rows = await (whereClauses.length
    ? q.where(and(...whereClauses))
    : q
  ).orderBy(desc(expenses.date), desc(expenses.id));
  if (params.limit) {
    return rows.slice(0, params.limit);
  }
  return rows;
}

export async function createExpense(input: InsertExpense) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { notes, paymentMethod, type, ...rest } = input as InsertExpense & { notes?: string | null; paymentMethod?: "cash" | "card" | "upi" | "bank_transfer" | "other"; type?: "debit" | "credit" };
  await db.insert(expenses).values({ ...rest, ...(type ? { type } : {}), ...(paymentMethod ? { paymentMethod } : {}), ...(notes !== undefined ? { notes } : {}) });
  return true;
}


export async function updateExpense(
  id: number,
  input: {
    amount?: string;
    categoryId?: number;
    description?: string;
    date?: string | Date;
    type?: "debit" | "credit";
    notes?: string | null;
    paymentMethod?: "cash" | "card" | "upi" | "bank_transfer" | "other";
  }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { date, notes, paymentMethod, type, ...rest } = input;
  await db.update(expenses).set({
    ...rest,
    ...(date !== undefined ? { date: new Date(date) } : {}),
    ...(type ? { type } : {}),
    ...(notes !== undefined ? { notes } : {}),
    ...(paymentMethod ? { paymentMethod } : {}),
  }).where(eq(expenses.id, id));
  return true;
}

export async function deleteExpense(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(expenses).where(eq(expenses.id, id));
  return true;
}

/** Monthly summary: total spend + daily series for the given month (YYYY-MM). */
export async function getMonthlySummary(month: string) {
  const db = await getDb();
  if (!db) return { total: "0", count: 0, income: "0", from: month + "-01", to: month + "-31", daily: [] };
  const fromDate = new Date(month + "-01");
  const toDate = new Date(month + "-31");
  const monthFilter = and(gte(expenses.date, fromDate), lte(expenses.date, toDate));
  const rows = await db
    .select({ date: expenses.date, total: sum(expenses.amount) })
    .from(expenses)
    .where(and(monthFilter, eq(expenses.type, "debit")))
    .groupBy(expenses.date)
    .orderBy(asc(expenses.date));
  const total = await db
    .select({
      total: sum(expenses.amount),
      count: count(),
      income: sql<string>`COALESCE(SUM(CASE WHEN ${expenses.type} = 'credit' THEN ${expenses.amount} ELSE 0 END), 0)`,
    })
    .from(expenses)
    .where(monthFilter);
  return {
    total: total[0]?.total ?? "0",
    count: Number(total[0]?.count ?? 0),
    income: total[0]?.income ?? "0",
    from: fromDate,
    to: toDate,
    daily: rows.map(r => ({ date: r.date, total: r.total ?? "0" })),
  };
}

/** Period spending trend: per-day totals (expenses) over a day window ending at `end` (YYYY-MM-DD). */
export async function getDailyTrend(end: string, days: number) {
  const db = await getDb();
  if (!db) return [];
  const from = new Date(new Date(end).getTime() - (days - 1) * 86400000);
  const endFilter = and(gte(expenses.date, from), lte(expenses.date, new Date(end)));
  const rows = await db
    .select({
      date: expenses.date,
      expenseTotal: sql<string>`COALESCE(SUM(CASE WHEN ${expenses.type} = 'debit' THEN ${expenses.amount} ELSE 0 END), 0)`,
      incomeTotal: sql<string>`COALESCE(SUM(CASE WHEN ${expenses.type} = 'credit' THEN ${expenses.amount} ELSE 0 END), 0)`,
    })
    .from(expenses)
    .where(endFilter)
    .groupBy(expenses.date)
    .orderBy(asc(expenses.date));
  return rows.map(r => ({
    date: r.date,
    expenseTotal: r.expenseTotal ?? "0",
    incomeTotal: r.incomeTotal ?? "0",
  }));
}

/** Income-only daily trend over a day window ending at `end` (YYYY-MM-DD). */
export async function getIncomeTrend(end: string, days: number) {
  const db = await getDb();
  if (!db) return [];
  const from = new Date(new Date(end).getTime() - (days - 1) * 86400000);
  const rows = await db
    .select({ date: expenses.date, total: sum(expenses.amount) })
    .from(expenses)
    .where(and(gte(expenses.date, from), lte(expenses.date, new Date(end)), eq(expenses.type, "credit")))
    .groupBy(expenses.date)
    .orderBy(asc(expenses.date));
  return rows.map(r => ({ date: r.date, total: r.total ?? "0" }));
}

/** Two-month snapshot for the Monthly Review comparison (YYYY-MM). */
export async function getMonthSnapshot(month: string) {
  const db = await getDb();
  if (!db) return { expenses: "0", income: "0", count: 0 };
  const fromDate = new Date(month + "-01");
  const toDate = new Date(month + "-31");
  const monthFilter = and(gte(expenses.date, fromDate), lte(expenses.date, toDate));
  const total = await db
    .select({
      expenses: sql<string>`COALESCE(SUM(CASE WHEN ${expenses.type} = 'debit' THEN ${expenses.amount} ELSE 0 END), 0)`,
      income: sql<string>`COALESCE(SUM(CASE WHEN ${expenses.type} = 'credit' THEN ${expenses.amount} ELSE 0 END), 0)`,
      count: count(),
    })
    .from(expenses)
    .where(monthFilter);
  return {
    expenses: total[0]?.expenses ?? "0",
    income: total[0]?.income ?? "0",
    count: Number(total[0]?.count ?? 0),
  };
}

export async function getCategoryBreakdown(fromDate: string, toDate: string, type?: "debit" | "credit") {
  const db = await getDb();
  if (!db) return [];
  const monthFilter = and(
    gte(expenses.date, new Date(fromDate)),
    lte(expenses.date, new Date(toDate)),
    ...(type ? [eq(expenses.type, type)] : [])
  );
  return db
    .select({
      categoryId: expenses.categoryId,
      categoryName: categories.name,
      total: sql<string>`SUM(${expenses.amount})`,
    })
    .from(expenses)
    .innerJoin(categories, eq(expenses.categoryId, categories.id))
    .where(monthFilter)
    .groupBy(expenses.categoryId, categories.name)
    .orderBy(sql`SUM(${expenses.amount}) DESC`);
}
