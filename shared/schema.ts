import { pgTable, text, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").notNull().default("agent"), // agent, manager, hr, admin
  fullName: text("full_name").notNull(),
  firstName: text("first_name"),
  lastName: text("last_name"),
  matricule: text("matricule"),
  email: text("email"),
  hireDate: text("hire_date"),
  familialStatus: text("familial_status"), // single, married, divorced, widowed
  bloodType: text("blood_type"), // O+, O-, A+, A-, B+, B-, AB+, AB-
  department: text("department"),
});

export const requests = pgTable("requests", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  type: text("type").notNull(), // leave, document
  documentType: text("document_type"), // attestation_travail, releve_emolument, certificat_travail, etc.
  status: text("status").notNull().default("submitted"), // submitted, validated_manager, approved_hr, completed, rejected
  description: text("description").notNull(),
  reason: text("reason"),
  fileData: text("file_data"), // base64 encoded file
  fileName: text("file_name"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const missions = pgTable("missions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  status: text("status").notNull().default("active"), // active, completed
  reportText: text("report_text"),
  reportFileName: text("report_file_name"),
  reportFileData: text("report_file_data"), // base64 encoded file
  createdAt: timestamp("created_at").defaultNow(),
});

export const faqs = pgTable("faqs", {
  id: serial("id").primaryKey(),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
});

export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  message: text("message").notNull(),
  isRead: boolean("is_read").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const questions = pgTable("questions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  question: text("question").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const profileCorrections = pgTable("profile_corrections", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  fieldName: text("field_name").notNull(), // firstName, lastName, email, hireDate, etc
  currentValue: text("current_value"),
  newValue: text("new_value").notNull(),
  status: text("status").notNull().default("submitted"), // submitted, approved, rejected
  reason: text("reason"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const passwordChangeRequests = pgTable("password_change_requests", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  status: text("status").notNull().default("submitted"), // submitted, approved, rejected
  reason: text("reason"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const recruitmentRequests = pgTable("recruitment_requests", {
  id: serial("id").primaryKey(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  contractType: text("contract_type"),
  proposedPosition: text("proposed_position"),
  department: text("department"),
  salary: text("salary"),
  description: text("description"),
  status: text("status").notNull().default("submitted"), // submitted, approved, rejected
  reason: text("reason"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).omit({ id: true });
export const insertRequestSchema = createInsertSchema(requests).omit({ id: true, createdAt: true }).extend({
  documentType: z.string().optional(),
  fileData: z.string().optional(),
  fileName: z.string().optional(),
});
export const insertMissionSchema = createInsertSchema(missions).omit({ id: true, createdAt: true });
export const insertFaqSchema = createInsertSchema(faqs).omit({ id: true });
export const insertNotificationSchema = createInsertSchema(notifications).omit({ id: true, createdAt: true });
export const insertQuestionSchema = createInsertSchema(questions).omit({ id: true, createdAt: true });
export const insertProfileCorrectionSchema = createInsertSchema(profileCorrections).omit({ id: true, createdAt: true });
export const insertPasswordChangeRequestSchema = createInsertSchema(passwordChangeRequests).omit({ id: true, createdAt: true });
export const insertRecruitmentRequestSchema = createInsertSchema(recruitmentRequests).omit({ id: true, createdAt: true });

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Request = typeof requests.$inferSelect;
export type InsertRequest = z.infer<typeof insertRequestSchema>;

export type Mission = typeof missions.$inferSelect;
export type InsertMission = z.infer<typeof insertMissionSchema>;

export type Faq = typeof faqs.$inferSelect;
export type InsertFaq = z.infer<typeof insertFaqSchema>;

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = z.infer<typeof insertNotificationSchema>;

export type Question = typeof questions.$inferSelect;
export type InsertQuestion = z.infer<typeof insertQuestionSchema>;

export type ProfileCorrection = typeof profileCorrections.$inferSelect;
export type InsertProfileCorrection = z.infer<typeof insertProfileCorrectionSchema>;

export type PasswordChangeRequest = typeof passwordChangeRequests.$inferSelect;
export type InsertPasswordChangeRequest = z.infer<typeof insertPasswordChangeRequestSchema>;

export type RecruitmentRequest = typeof recruitmentRequests.$inferSelect;
export type InsertRecruitmentRequest = z.infer<typeof insertRecruitmentRequestSchema>;
