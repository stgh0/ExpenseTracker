import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function createAnonymousContext(): TrpcContext {
  return {
    user: null,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

const caller = appRouter.createCaller(createAnonymousContext());

describe("expenses router", () => {
  it("seeds a category, creates an expense, lists it, updates it, then cleans up", async () => {
    const allBefore = await caller.categories.list();
    let cat = allBefore.find(c => c.name === "Ledger Test");
    if (!cat) {
      cat = (await caller.categories.create({ name: "Ledger Test" })).find(
        c => c.name === "Ledger Test"
      );
    }
    expect(cat).toBeTruthy();
    const categoryId = cat!.id;

    await caller.expenses.create({
      amount: "42.50",
      categoryId,
      description: "Stationery shop",
      date: "2026-08-13",
    });

    const listed = await caller.expenses.list({});
    const created = listed.find(e => e.description === "Stationery shop");
    expect(created).toBeTruthy();
    expect(String(created!.amount)).toBe("42.50");
    expect(created!.categoryName).toBe("Ledger Test");

    await caller.expenses.update({
      id: created!.id,
      description: "Stationery shop (edited)",
    });
    const updated = await caller.expenses.list({});
    const edited = updated.find(e => e.id === created!.id);
    expect(edited!.description).toBe("Stationery shop (edited)");

    await caller.expenses.delete({ id: created!.id });
    const afterDelete = await caller.expenses.list({});
    expect(afterDelete.find(e => e.id === created!.id)).toBeUndefined();

    await caller.categories.delete({ id: categoryId });
  });

  it("rejects an invalid amount format", async () => {
    await expect(
      caller.expenses.create({
        amount: "not-a-number",
        categoryId: 1,
        description: "x",
        date: "2026-08-13",
      })
    ).rejects.toThrow();
  });

  it("summarises monthly spend", async () => {
    const allBefore = await caller.categories.list();
    let cat = allBefore.find(c => c.name === "Ledger Sum");
    if (!cat) {
      cat = (await caller.categories.create({ name: "Ledger Sum" })).find(
        c => c.name === "Ledger Sum"
      )!;
    }

    await caller.expenses.create({
      amount: "10.00",
      categoryId: cat.id,
      description: "s1",
      date: "2024-07-05",
    });
    await caller.expenses.create({
      amount: "5.50",
      categoryId: cat.id,
      description: "s2",
      date: "2024-07-20",
    });

    const summary = await caller.summary.monthly({ month: "2024-07" });
    expect(String(summary.total)).toBe("15.50");
    expect(summary.daily).toHaveLength(2);

    const all = await caller.expenses.list({});
    for (const e of all.filter(x => x.categoryName === "Ledger Sum")) {
      await caller.expenses.delete({ id: e.id });
    }
    await caller.categories.delete({ id: cat.id });
  });
});

describe("categories router", () => {
  it("creates, renames, and deletes a category", async () => {
    const created = await caller.categories.create({ name: "Rent Test" });
    const cat = created.find(c => c.name === "Rent Test")!;
    expect(cat).toBeTruthy();

    const renamed = await caller.categories.update({ id: cat.id, name: "Rent Test (renamed)" });
    expect(renamed.find(c => c.id === cat.id)?.name).toBe("Rent Test (renamed)");

    await caller.categories.delete({ id: cat.id });
    const after = await caller.categories.list();
    expect(after.find(c => c.id === cat.id)).toBeUndefined();
  });
});
