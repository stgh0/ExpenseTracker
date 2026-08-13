import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { importRouter } from "./importRouter";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import {
  listExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
  getMonthlySummary,
  getDailyTrend,
  getIncomeTrend,
  getMonthSnapshot,
  getCategoryBreakdown,
  listCategories,
  listCategoriesByType,
  createCategory,
  updateCategory,
  deleteCategory,
} from "./db";

export const appRouter = router({
  // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  expenses: router({
    /** List expenses with optional category and date-range filters. */
    list: publicProcedure
      .input(
        z
          .object({
            categoryId: z.number().int().optional(),
            fromDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
            toDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
            type: z.enum(["debit", "credit"]).optional(),
            paymentMethod: z.enum(["cash", "card", "upi", "bank_transfer", "other"]).optional(),
            search: z.string().max(128).optional(),
            limit: z.number().int().min(1).max(500).optional(),
          })
          .optional()
      )
      .query(({ input }) => listExpenses(input ?? {})),

    /** Create a new expense entry. */
    create: publicProcedure
      .input(
        z.object({
          amount: z.string().regex(/^\d+(\.\d{1,2})?$/, "Amount must be a positive number with at most 2 decimals"),
          categoryId: z.number().int().positive(),
          description: z.string().max(255).optional(),
          notes: z.string().max(1000).optional(),
          paymentMethod: z.enum(["cash", "card", "upi", "bank_transfer", "other"]).optional(),
          type: z.enum(["debit", "credit"]).optional(),
          date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        })
      )
      .mutation(({ input }) =>
        createExpense({
          amount: input.amount,
          categoryId: input.categoryId,
          description: input.description ?? "",
          notes: input.notes ?? null,
          paymentMethod: input.paymentMethod ?? "cash",
          type: input.type ?? "debit",
          date: new Date(input.date),
        })
      ),

    /** Update an existing expense entry. */
    update: publicProcedure
      .input(
        z.object({
          id: z.number().int().positive(),
          amount: z.string().regex(/^\d+(\.\d{1,2})?$/).optional(),
          categoryId: z.number().int().positive().optional(),
          description: z.string().max(255).optional(),
          notes: z.string().max(1000).optional(),
          paymentMethod: z.enum(["cash", "card", "upi", "bank_transfer", "other"]).optional(),
          type: z.enum(["debit", "credit"]).optional(),
          date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
        })
      )
      .mutation(({ input }) => {
        const { id, date, ...fields } = input;
        return updateExpense(id, {
          ...fields,
          ...(date ? { date: new Date(date) } : {}),
        });
      }),

    /** Delete an expense entry. */
    delete: publicProcedure
      .input(z.object({ id: z.number().int().positive() }))
      .mutation(({ input }) => deleteExpense(input.id)),
  }),

  summary: router({
    /** Monthly spend summary: total + daily series for a given month (YYYY-MM). */
    monthly: publicProcedure
      .input(
        z
          .object({ month: z.string().regex(/^\d{4}-\d{2}$/) })
          .optional()
      )
      .query(({ input }) => {
        const month =
          input?.month ??
          new Date().toISOString().slice(0, 7);
        return getMonthlySummary(month);
      }),
  }),

  trend: router({
    /** Per-day spend totals over the last N days ending on `end` (YYYY-MM-DD). */
    daily: publicProcedure
      .input(
        z.object({
          end: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
          days: z.number().int().min(7).max(400).default(30),
        })
      )
      .query(({ input }) =>
        getDailyTrend(input.end ?? new Date().toISOString().slice(0, 10), input.days)
      ),

    /** Per-day income totals over the last N days ending on `end` (YYYY-MM-DD). */
    incomeDaily: publicProcedure
      .input(
        z.object({
          end: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
          days: z.number().int().min(7).max(400).default(30),
        })
      )
      .query(({ input }) =>
        getIncomeTrend(input.end ?? new Date().toISOString().slice(0, 10), input.days)
      ),
  }),

  review: router({
    /** Two-month snapshot for the Monthly Review comparison (YYYY-MM). */
    month: publicProcedure
      .input(z.object({ month: z.string().regex(/^\d{4}-\d{2}$/) }))
      .query(({ input }) => getMonthSnapshot(input.month)),
  }),

  categories: router({
    list: publicProcedure.query(() => listCategories()),

    create: publicProcedure
      .input(
        z.object({
          name: z.string().trim().min(1).max(64),
          type: z.enum(["expense", "income"]).default("expense"),
        })
      )
      .mutation(({ input }) => createCategory({ name: input.name, type: input.type })),

    update: publicProcedure
      .input(
        z.object({
          id: z.number().int().positive(),
          name: z.string().trim().min(1).max(64),
          type: z.enum(["expense", "income"]).optional(),
        })
      )
      .mutation(({ input }) => updateCategory(input.id, { name: input.name, ...(input.type !== undefined ? { type: input.type } : {}) })),

    /** Category list filtered to one flow type (income source categories vs expense categories). */
    listByType: publicProcedure
      .input(z.object({ type: z.enum(["expense", "income"]) }))
      .query(({ input }) => listCategoriesByType(input.type)),

    delete: publicProcedure
      .input(z.object({ id: z.number().int().positive() }))
      .mutation(({ input }) => deleteCategory(input.id)),
  }),

  import: importRouter,

  reports: router({
    /** Category spend breakdown for a date range, optionally filtered to debits or credits. */
    breakdown: publicProcedure
      .input(
        z.object({
          fromDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
          toDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
          type: z.enum(["debit", "credit"]).optional(),
        })
      )
      .query(({ input }) => getCategoryBreakdown(input.fromDate, input.toDate, input.type)),
  }),
});

export type AppRouter = typeof appRouter;
