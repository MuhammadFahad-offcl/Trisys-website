import type { Tables, TablesInsert } from "./database";

export type InquiryRow = Tables<"inquiries">;
export type NewInquiry = TablesInsert<"inquiries">;
