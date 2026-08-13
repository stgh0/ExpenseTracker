import { z } from "zod";
import {
  parseCsvText,
  parsePdfStatement,
  extractPdfText,
  type ParsedEntry,
} from "./statementParsers";
import { publicProcedure, router } from "./_core/trpc";
import {
  createExpense,
  createCategory,
  listCategories,
} from "./db";

export const importRouter = router({
  /** Parse uploaded statement content (CSV text or PDF base64) into candidate entries. */
  parseFile: publicProcedure
    .input(
      z.object({
        content: z.string().min(10),
        base64: z.string().optional(),
        fileName: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      let text: string;
      if (input.base64) {
        const buf = Buffer.from(input.base64, "base64");
        text = await extractPdfText(buf);
      } else {
        text = input.content;
      }
      const fileName = input.fileName ?? "";
      const result = fileName.toLowerCase().endsWith(".pdf")
        ? parsePdfStatement(text, fileName)
        : parseCsvText(text, fileName);
      return {
        sourceName: result.sourceName,
        notes: result.notes,
        entries: result.entries.map((row: ParsedEntry) => ({
          ...row,
          categoryId: null,
          newCategory: "",
        })),
      };
    }),

  /** Post parsed candidate entries to the ledger, creating new categories when requested. */
  postEntries: publicProcedure
    .input(
      z.object({
        entries: z.array(
          z.object({
            date: z.string(),
            amount: z.string().min(1),
            type: z.enum(["debit", "credit"]),
            description: z.string(),
            paymentHint: z.enum(["upi", "bank_transfer", "card", "cash", "other"]),
            categoryId: z.number().nullable(),
            newCategory: z.string().optional(),
            notes: z.string().optional(),
          })
        ),
      })
    )
    .mutation(async ({ input }) => {
      const existingCategories = await listCategories();
      const created: Record<string, number> = {};
      const posted = [];
      for (const entry of input.entries) {
        let categoryId = entry.categoryId;
        if (categoryId === null || categoryId === undefined) {
          const label = (entry.newCategory ?? "Imported").trim();
          if (!created[label]) {
            const existing = existingCategories.find(
              c => c.name.toLowerCase() === label.toLowerCase()
            );
            if (existing) {
              created[label] = existing.id;
            } else {
              await createCategory({ name: label });
              // refetch to get the inserted id (auto-increment)
              const refreshed = await listCategories();
              const fresh = refreshed.find(c => c.name === label);
              created[label] = fresh ? fresh.id : existingCategories[0]?.id ?? 0;
            }
          }
          categoryId = created[label];
        }
        await createExpense({
          amount: entry.amount,
          categoryId: categoryId!,
          type: entry.type,
          description: entry.description,
          date: new Date(entry.date),
          paymentMethod: entry.paymentHint,
          notes: entry.notes ?? "",
        } as Parameters<typeof createExpense>[0]);
        posted.push(entry);
      }
      return { posted: posted.length };
    }),
});
