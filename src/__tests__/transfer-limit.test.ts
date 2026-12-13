import { describe, expect, it, beforeEach, afterEach, vi } from "vitest";
import {
  seedDatabase,
  getAllUsers,
  getAllTransactions,
  getAllForEntity,
  getAllPaymentAttempts,
  getAllPublicTransactions,
  getBankTransfersByUserId,
  getNotificationsByUserId,
  getTransactionsForUserByObj,
  getTransactionsForUserContacts,
  getUserById,
  getUsedToday,
  createTransaction,
  createUser,
  createContactForUser,
  DailyLimitExceededError,
  InvalidPaymentAmountError,
  DEFAULT_DAILY_LIMIT,
} from "../../backend/database";
import {
  User,
  Transaction,
  DefaultPrivacyLevel,
  TransactionPayload,
  TransactionStatus,
  PaymentAttemptOutcome,
  DAILY_LIMIT_EXCEEDED,
} from "../../src/models";

// Amounts passed to pay() are in dollars; the data layer stores and reports cents.
const dollars = (amount: number) => amount * 100;

describe("Daily transfer limit", () => {
  let sender: User;
  let receiver: User;

  const details = (from: User, to: User, amount: number): TransactionPayload => ({
    source: "",
    senderId: from.id,
    receiverId: to.id,
    description: `Payment: ${from.id} to ${to.id}`,
    amount,
    privacyLevel: DefaultPrivacyLevel.public,
    status: TransactionStatus.pending,
  });

  const pay = (amount: number, from: User = sender, to: User = receiver) =>
    createTransaction(from.id, "payment", details(from, to, amount));

  const refusalOf = (action: () => unknown): DailyLimitExceededError => {
    try {
      action();
    } catch (error) {
      expect(error).toBeInstanceOf(DailyLimitExceededError);
      return error as DailyLimitExceededError;
    }
    throw new Error("expected the payment to be refused by the daily limit");
  };

  const snapshot = () => ({
    senderBalance: getUserById(sender.id).balance,
    receiverBalance: getUserById(receiver.id).balance,
    transactions: getAllTransactions().length,
    bankTransfers: getAllForEntity("banktransfers").length,
    senderBankTransfers: getBankTransfersByUserId(sender.id).length,
    notifications: getAllForEntity("notifications").length,
    receiverNotifications: getNotificationsByUserId(receiver.id).length,
    personal: getTransactionsForUserByObj(sender.id, {}).length,
    receiverPersonal: getTransactionsForUserByObj(receiver.id, {}).length,
    contacts: getTransactionsForUserContacts(receiver.id).length,
    public: getAllPublicTransactions().length,
  });

  beforeEach(() => {
    seedDatabase();
    sender = getAllUsers()[0];
    receiver = getAllUsers()[1];
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("REQ-01 default limit", () => {
    it("refuses $1,500 from a seed customer with limit $1,000", () => {
      const refusal = refusalOf(() => pay(1500));
      expect(refusal.limit).toBe(dollars(1000));
      expect(DEFAULT_DAILY_LIMIT).toBe(dollars(1000));
    });

    it("refuses $1,500 from a customer created after the build with limit $1,000", () => {
      const newCustomer = createUser({
        firstName: "Ana",
        lastName: "New",
        username: "ana.new",
        password: "s3cret",
        email: "ana.new@example.com",
        phoneNumber: "555-0100",
        balance: dollars(5000),
        avatar: "",
        defaultPrivacyLevel: DefaultPrivacyLevel.public,
      });

      const refusal = refusalOf(() => pay(1500, newCustomer));
      expect(refusal.limit).toBe(dollars(1000));
      expect(refusal.usedToday).toBe(0);
    });
  });

  describe("REQ-02 used today", () => {
    it("counts only payments sent in the current UTC day", () => {
      vi.useFakeTimers();

      vi.setSystemTime(new Date("2026-03-09T23:59:00.000Z"));
      pay(500);

      vi.setSystemTime(new Date("2026-03-10T00:01:00.000Z"));
      pay(200);

      // money received and a payment request created today do not count
      vi.setSystemTime(new Date("2026-03-10T09:00:00.000Z"));
      pay(400, receiver, sender);
      createTransaction(sender.id, "request", details(sender, receiver, 300));

      vi.setSystemTime(new Date("2026-03-10T12:00:00.000Z"));
      expect(getUsedToday(sender.id)).toBe(dollars(200));

      const refusal = refusalOf(() => pay(900));
      expect(refusal.usedToday).toBe(dollars(200));
    });

    it("starts again from zero when the UTC day turns", () => {
      vi.useFakeTimers();

      vi.setSystemTime(new Date("2026-03-09T23:59:00.000Z"));
      pay(1000);
      refusalOf(() => pay(1));

      vi.setSystemTime(new Date("2026-03-10T00:00:00.000Z"));
      expect(getUsedToday(sender.id)).toBe(0);
      expect(pay(1000).status).toBe("complete");
    });
  });

  describe("REQ-03 within the limit", () => {
    it("completes a payment within the limit with balances, notification and list entry", () => {
      pay(200);
      const before = snapshot();

      const payment = pay(300);

      expect(payment.id).toBeDefined();
      expect(payment.status).toBe("complete");
      expect(payment.requestStatus).not.toBeDefined();

      const after = snapshot();
      expect(after.senderBalance).toBe(before.senderBalance - dollars(300));
      expect(after.receiverBalance).toBe(before.receiverBalance + dollars(300));
      expect(after.receiverNotifications).toBe(before.receiverNotifications + 1);
      expect(after.transactions).toBe(before.transactions + 1);
      const personal: Transaction[] = getTransactionsForUserByObj(sender.id, {});
      expect(personal.map((item) => item.id)).toContain(payment.id);
      expect(getUsedToday(sender.id)).toBe(dollars(500));
    });

    it("completes a payment that takes used today exactly to the limit, and refuses $1 more", () => {
      pay(800);

      expect(pay(200).status).toBe("complete");
      expect(getUsedToday(sender.id)).toBe(dollars(1000));

      const refusal = refusalOf(() => pay(1));
      expect(refusal.usedToday).toBe(dollars(1000));
      expect(refusal.availableToday).toBe(0);
    });
  });

  describe("REQ-04, INV-1 above the limit", () => {
    it("refuses $300 when $800 is used", () => {
      pay(800);
      refusalOf(() => pay(300));
      expect(getUsedToday(sender.id)).toBe(dollars(800));
    });

    it("refuses an amount larger than the whole limit", () => {
      refusalOf(() => pay(1500));
      expect(getUsedToday(sender.id)).toBe(0);
    });
  });

  describe("REQ-35 amount not above zero", () => {
    it("rejects $0 and -$50 with an error that is not the refusal, and moves nothing", () => {
      const before = snapshot();

      [0, -50].forEach((amount) => {
        let caught: unknown;
        try {
          pay(amount);
        } catch (error) {
          caught = error;
        }
        expect(caught).toBeInstanceOf(InvalidPaymentAmountError);
        expect(caught).not.toBeInstanceOf(DailyLimitExceededError);
        expect(caught).not.toHaveProperty("code");
      });

      expect(snapshot()).toEqual(before);
      expect(getUsedToday(sender.id)).toBe(0);
    });

    it("leaves the creation of a payment request as it was", () => {
      const request = createTransaction(sender.id, "request", details(sender, receiver, 5000));
      expect(request.status).toBe("pending");
      expect(request.requestStatus).toBe("pending");
      expect(getAllPaymentAttempts()).toHaveLength(0);
    });
  });

  describe("REQ-05 one at a time", () => {
    // createTransaction checks and writes synchronously, so two payments cannot interleave
    it("refuses the second of two $600 payments with used today $600", () => {
      expect(pay(600).status).toBe("complete");

      const refusal = refusalOf(() => pay(600));
      expect(refusal.usedToday).toBe(dollars(600));
      expect(getUsedToday(sender.id)).toBe(dollars(600));
    });
  });

  describe("REQ-06, REQ-07 refusal content and code", () => {
    it("returns limit, used today, available today and its own code", () => {
      pay(800);

      const refusal = refusalOf(() => pay(300));

      expect(refusal.limit).toBe(dollars(1000));
      expect(refusal.usedToday).toBe(dollars(800));
      expect(refusal.availableToday).toBe(dollars(200));
      expect(refusal.code).toBe("DAILY_LIMIT_EXCEEDED");
      expect(refusal.code).toBe(DAILY_LIMIT_EXCEEDED);
    });
  });

  describe("REQ-08, REQ-09, REQ-10, INV-3, INV-4 refusal leaves no trace", () => {
    it("keeps balances, bank transfers, notifications and every list as they were", () => {
      // the receiver has the sender as a contact, so the contacts list would show a new entry
      createContactForUser(receiver.id, sender.id);
      pay(800);
      const before = snapshot();

      refusalOf(() => pay(300));

      expect(snapshot()).toEqual(before);
    });

    it("draws nothing from the bank when the refused amount exceeds the balance", () => {
      const before = snapshot();

      refusalOf(() => pay(sender.balance / 100 + 5000));

      expect(snapshot()).toEqual(before);
    });
  });

  describe("REQ-27, REQ-28, KR-1 records", () => {
    it("writes one record per payment attempt, with the refusal code when refused", () => {
      expect(getAllPaymentAttempts()).toHaveLength(0);

      const payment = pay(800);
      refusalOf(() => pay(300));

      const records = getAllPaymentAttempts();
      expect(records).toHaveLength(2);

      expect(records[0]).toMatchObject({
        userId: sender.id,
        kind: "payment",
        amount: dollars(800),
        outcome: PaymentAttemptOutcome.completed,
        transactionId: payment.id,
      });
      expect(records[0].errorCode).not.toBeDefined();

      expect(records[1]).toMatchObject({
        userId: sender.id,
        kind: "payment",
        amount: dollars(300),
        outcome: PaymentAttemptOutcome.refused,
        errorCode: DAILY_LIMIT_EXCEEDED,
      });
      expect(records[1].transactionId).not.toBeDefined();

      // KR-1 is countable from the records alone
      const refusedByLimit = records.filter((record) => record.errorCode === DAILY_LIMIT_EXCEEDED);
      expect(refusedByLimit.length / records.length).toBe(0.5);
    });
  });
});
