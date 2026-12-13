export enum PaymentAttemptKind {
  payment = "payment",
}

export enum PaymentAttemptOutcome {
  completed = "completed",
  refused = "refused",
}

export const DAILY_LIMIT_EXCEEDED = "DAILY_LIMIT_EXCEEDED";

// One entry in the API's log of payment attempts. Never shown in the app.
export interface PaymentAttempt {
  id: string;
  userId: string;
  kind: PaymentAttemptKind;
  amount: number; // in cents, like Transaction.amount
  outcome: PaymentAttemptOutcome;
  errorCode?: string; // set when refused
  transactionId?: string; // set when completed
  createdAt: Date;
}

// Body of the API's refusal of a payment above the daily limit. Amounts in cents.
export interface DailyLimitRefusal {
  code: typeof DAILY_LIMIT_EXCEEDED;
  limit: number;
  usedToday: number;
  availableToday: number;
}
