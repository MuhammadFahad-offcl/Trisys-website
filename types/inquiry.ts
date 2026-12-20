import type { Tables, TablesInsert } from "./database";

export type InquiryRow = Tables<"inquiries">;
export type NewInquiry = TablesInsert<"inquiries">;
/** What the daily reminder says about an inquiry nobody has picked up. */
export type WaitingInquiry = Pick<
  InquiryRow,
  "created_at" | "full_name" | "work_email" | "company"
>;
