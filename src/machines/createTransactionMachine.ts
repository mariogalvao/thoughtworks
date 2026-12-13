import { omit } from "lodash/fp";
import { Machine, assign } from "xstate";
import { httpClient } from "../utils/asyncUtils";
import { User, TransactionCreatePayload, DAILY_LIMIT_EXCEEDED } from "../models";
import { authService } from "./authMachine";
import { backendPort } from "../utils/portUtils";

export interface CreateTransactionMachineSchema {
  states: {
    stepOne: {};
    stepTwo: {};
    creating: {};
    stepThree: {};
  };
}

export type CreateTransactionMachineEvents =
  | { type: "SET_USERS" }
  | { type: "CREATE" }
  | { type: "RESET" };

// Why the API did not create the transaction. Amounts are in cents.
export type TransactionSubmissionError =
  | { kind: "dailyLimit"; limit: number; usedToday: number; availableToday: number }
  | { kind: "invalidAmount" }
  | { kind: "unknown" };

export interface CreateTransactionMachineContext {
  sender: User;
  receiver: User;
  transactionDetails: TransactionCreatePayload;
  submissionError?: TransactionSubmissionError;
}

export const toSubmissionError = (error: any): TransactionSubmissionError => {
  const status = error?.response?.status;
  const data = error?.response?.data;

  if (status === 403 && data?.code === DAILY_LIMIT_EXCEEDED) {
    return {
      kind: "dailyLimit",
      limit: data.limit,
      usedToday: data.usedToday,
      availableToday: data.availableToday,
    };
  }
  if (
    status === 422 &&
    Array.isArray(data?.errors) &&
    data.errors.some((item: any) => item?.param === "amount")
  ) {
    return { kind: "invalidAmount" };
  }
  return { kind: "unknown" };
};

export const createTransactionMachine = Machine<
  CreateTransactionMachineContext,
  CreateTransactionMachineSchema,
  CreateTransactionMachineEvents
>(
  {
    id: "createTransaction",
    initial: "stepOne",
    states: {
      stepOne: {
        entry: "clearContext",
        on: {
          SET_USERS: { target: "stepTwo", actions: "setSenderAndReceiver" },
        },
      },
      stepTwo: {
        on: {
          CREATE: "creating",
        },
      },
      creating: {
        entry: ["clearSubmissionError", "setTransactionDetails"],
        invoke: {
          src: "createTransaction",
          onDone: { target: "stepThree", actions: "onTransactionCreated" },
          // back to the payment step; sender and receiver stay in context
          onError: { target: "stepTwo", actions: "setSubmissionError" },
        },
      },
      stepThree: {
        on: {
          RESET: "stepOne",
        },
      },
    },
  },
  {
    services: {
      createTransaction: async (ctx, event: any) => {
        const payload = omit("type", event);
        const resp = await httpClient.post(`http://localhost:${backendPort}/transactions`, payload);
        authService.send("REFRESH");
        return resp.data;
      },
    },
    actions: {
      setSenderAndReceiver: assign((ctx, event: any) => ({
        sender: event.sender,
        receiver: event.receiver,
      })),
      setTransactionDetails: assign((ctx, event: any) => ({
        transactionDetails: event,
      })),
      setSubmissionError: assign((ctx, event: any) => ({
        submissionError: toSubmissionError(event.data),
      })),
      clearSubmissionError: assign((ctx, event: any) => ({
        submissionError: undefined,
      })),
      clearContext: assign((ctx, event: any) => ({
        submissionError: undefined,
      })),
      // replaced by the container, which owns the snackbar
      onTransactionCreated: () => {},
    },
  }
);
