import { describe, it, expect } from "vitest";
import { parseCsvText, parseDate, parseAmount, parsePdfStatement } from "./statementParsers";

const SBI_CSV = `Date,Details,Debit Amount,Credit Amount,Value Date,Balance
01-08-2026,Groceries - BigBasket,845.00,,01-08-2026,52000.00
02-08-2026,Salary Credit - Employer,,55000.00,02-08-2026,107000.00
03-08-2026,UPI/SWIGGY,312.50,,03-08-2026,106687.50
04-08-2026,NEFT-RENT-LANDLORD,15000.00,,04-08-2026,91687.50`;

const UPI_CSV = `Date,Transaction ID,Description,Amount,Type
05-08-2026,TXN001,PhonePe - Petrol Pump,1250.00,DEBIT
06-08-2026,TXN002,GPay - Rent,15000.00,DEBIT
07-08-2026,TXN003,Received from Friend,2500.00,CREDIT`;

const PAYTM_CSV = `Payment Date,Transaction Description,Amount (INR),Payment Mode
10/08/2026,Grocery store payment,-420.00,UPI
11/08/2026,Cashback received,50.00,UPI
12/08/2026,Electricity bill,-1850.00,UPI`;

describe("parseDate", () => {
  it("keeps ISO dates", () => expect(parseDate("2026-08-13")).toBe("2026-08-13"));
  it("converts DD-MM-YYYY", () => expect(parseDate("13-08-2026")).toBe("2026-08-13"));
  it("converts DD/MM/YYYY with 2-digit year", () => expect(parseDate("5/8/26")).toBe("2026-08-05"));
  it("returns null for garbage", () => expect(parseDate("not a date")).toBeNull());
});

describe("parseAmount", () => {
  it("strips ₹ and commas", () => expect(parseAmount("₹1,250.50")).toBe("1250.50"));
  it("returns the signed value for negative amounts", () => expect(parseAmount("-312.5")).toBe("-312.50"));
  it("returns null for empty / non-numeric", () => {
    expect(parseAmount("")).toBeNull();
    expect(parseAmount("-")).toBeNull();
  });
});

describe("parseCsvText", () => {
  it("parses SBI-style CSV with separate debit/credit columns", () => {
    const r = parseCsvText(SBI_CSV, "sbi-statement.csv");
    expect(r.sourceName).toBe("SBI Bank");
    expect(r.entries.length).toBe(4);
    const groceries = r.entries.find(e => /BigBasket/i.test(e.description));
    expect(groceries?.amount).toBe("845.00");
    expect(groceries?.type).toBe("debit");
    const salary = r.entries.find(e => /Salary/i.test(e.description));
    expect(salary?.type).toBe("credit");
    expect(salary?.amount).toBe("55000.00");
  });

  it("parses UPI app CSV with amount + type columns", () => {
    const r = parseCsvText(UPI_CSV, "phonepe-history.csv");
    expect(r.sourceName).toBe("PhonePe UPI");
    expect(r.entries.length).toBe(3);
    expect(r.entries[2].type).toBe("credit");
    expect(r.entries[2].amount).toBe("2500.00");
  });

  it("parses Paytm-style signed amounts and converts dates", () => {
    const r = parseCsvText(PAYTM_CSV, "paytm-statement.csv");
    expect(r.sourceName).toBe("Paytm UPI");
    expect(r.entries.length).toBe(3);
    expect(r.entries[0].amount).toBe("420.00");
    expect(r.entries[0].type).toBe("debit");
    expect(r.entries[0].date).toBe("2026-08-10");
    expect(r.entries[1].type).toBe("credit");
  });

  it("returns a helpful note when no columns are recognized", () => {
    const r = parseCsvText("foo,bar\n1,2", "weird.csv");
    expect(r.entries.length).toBe(0);
    expect(r.notes.some(n => /date or amount/i.test(n))).toBe(true);
  });

  it("auto-detects payment hints", () => {
    const r = parseCsvText(
      "Date,Description,Amount\n2026-08-01,UPI - Swiggy,312.50\n2026-08-02,Cash withdrawal ATM,2000",
      "x.csv"
    );
    expect(r.entries[0].paymentHint).toBe("upi");
    expect(r.entries[1].paymentHint).toBe("cash");
  });
});

describe("parsePdfStatement", () => {
  it("extracts entries from text lines with dates and money", () => {
    const text = `
      Account Summary
      Opening Balance as on 01-08-2026: 50000.00
      05-08-2026 UPI-SWIGGY ORDER -312.50 Cr Dr Balance 49687.50
      06-08-2026 SALARY CREDIT 55000.00 Cr
      some non-transactional line
    `;
    const r = parsePdfStatement(text, "sbi-statement.pdf");
    expect(r.sourceName).toBe("SBI Bank");
    expect(r.entries.length).toBeGreaterThanOrEqual(1);
    const sal = r.entries.find(e => /SALARY/i.test(e.description));
    if (sal) expect(sal.type).toBe("credit");
  });
});
