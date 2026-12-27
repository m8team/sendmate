/**
 * "Need more?" in the dashboard asks which paid extras someone would want, and whether they'd pay about $12 a
 * month for them. None of them exist: these are the choices it offers, and the only ones the API counts.
 */
export const NEED_MORE_WANTS = ["auto_reply", "no_branding", "higher_limits"] as const;
export type NeedMoreWant = (typeof NEED_MORE_WANTS)[number];

export const NEED_MORE_PAY = ["yes", "maybe", "no"] as const;
export type NeedMorePay = (typeof NEED_MORE_PAY)[number];

/** An account's answer as it stands. Empty and null take an earlier one back. */
export interface NeedMoreAnswer {
  wants: NeedMoreWant[];
  pay: NeedMorePay | null;
}

/** For the admin page, over as long as counters are kept (about 100 days). Accounts, not taps. */
export interface AdminNeedMoreDto {
  opened: number;
  answered: number;
  pay: Record<NeedMorePay, number>;
  /** Per extra: the accounts that want it, and what the same accounts said about paying. */
  wants: ({ want: NeedMoreWant; accounts: number } & Record<NeedMorePay, number>)[];
}
