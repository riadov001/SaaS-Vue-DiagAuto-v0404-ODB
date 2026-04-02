import {
  pgTable,
  text,
  integer,
  real,
  timestamp,
  pgEnum,
  jsonb,
  uuid,
} from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const userRoleEnum = pgEnum("user_role", [
  "superadmin",
  "admin",
  "technician",
  "customer",
]);

export const appointmentStatusEnum = pgEnum("appointment_status", [
  "pending",
  "paid",
  "confirmed",
  "in_progress",
  "completed",
  "cancelled",
]);

export const usersTable = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  phone: text("phone"),
  role: userRoleEnum("role").notNull().default("customer"),
  stripeCustomerId: text("stripe_customer_id"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const appointmentsTable = pgTable("appointments", {
  id: uuid("id").primaryKey().defaultRandom(),
  customerId: uuid("customer_id").references(() => usersTable.id),
  technicianId: uuid("technician_id").references(() => usersTable.id),
  vehicleMake: text("vehicle_make").notNull(),
  vehicleModel: text("vehicle_model").notNull(),
  vehicleYear: integer("vehicle_year").notNull(),
  vehiclePlate: text("vehicle_plate"),
  customerName: text("customer_name").notNull(),
  customerEmail: text("customer_email").notNull(),
  customerPhone: text("customer_phone"),
  customerAddress: text("customer_address").notNull(),
  customerLat: real("customer_lat"),
  customerLng: real("customer_lng"),
  distanceKm: real("distance_km"),
  priceEuroCents: integer("price_euro_cents").notNull(),
  status: appointmentStatusEnum("status").notNull().default("pending"),
  scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
  notes: text("notes"),
  stripePaymentIntentId: text("stripe_payment_intent_id"),
  stripeCheckoutSessionId: text("stripe_checkout_session_id"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const invoicesTable = pgTable("invoices", {
  id: uuid("id").primaryKey().defaultRandom(),
  appointmentId: uuid("appointment_id")
    .notNull()
    .references(() => appointmentsTable.id),
  customerId: uuid("customer_id").references(() => usersTable.id),
  customerName: text("customer_name").notNull(),
  customerEmail: text("customer_email").notNull(),
  vehicleMake: text("vehicle_make").notNull(),
  vehicleModel: text("vehicle_model").notNull(),
  vehicleYear: integer("vehicle_year").notNull(),
  amountCents: integer("amount_cents").notNull(),
  issuedAt: timestamp("issued_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const interventionSheetsTable = pgTable("intervention_sheets", {
  id: uuid("id").primaryKey().defaultRandom(),
  appointmentId: uuid("appointment_id")
    .notNull()
    .unique()
    .references(() => appointmentsTable.id),
  obdCodes: text("obd_codes"),
  aiAnalysis: text("ai_analysis"),
  technicianNotes: text("technician_notes"),
  vehicleCondition: text("vehicle_condition"),
  recommendations: text("recommendations"),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const obdConfigTable = pgTable("obd_config", {
  id: uuid("id").primaryKey().defaultRandom(),
  cableName: text("cable_name").notNull().default("ELM327"),
  cableModel: text("cable_model").notNull().default("v2.1"),
  adapterType: text("adapter_type").notNull().default("Bluetooth"),
  baseLat: real("base_lat"),
  baseLng: real("base_lng"),
  baseAddress: text("base_address"),
  settings: jsonb("settings").$type<Record<string, unknown>>(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const timeclockEntriesTable = pgTable("timeclock_entries", {
  id: uuid("id").primaryKey().defaultRandom(),
  technicianId: uuid("technician_id")
    .notNull()
    .references(() => usersTable.id),
  appointmentId: uuid("appointment_id")
    .notNull()
    .references(() => appointmentsTable.id),
  clockedInAt: timestamp("clocked_in_at", { withTimezone: true }),
  clockedOutAt: timestamp("clocked_out_at", { withTimezone: true }),
  durationMinutes: integer("duration_minutes"),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(usersTable).omit({
  id: true,
  createdAt: true,
});
export const insertAppointmentSchema = createInsertSchema(
  appointmentsTable,
).omit({ id: true, createdAt: true });
export const insertInvoiceSchema = createInsertSchema(invoicesTable).omit({
  id: true,
  createdAt: true,
});
export const insertInterventionSheetSchema = createInsertSchema(
  interventionSheetsTable,
).omit({ id: true, createdAt: true });
export const insertObdConfigSchema = createInsertSchema(obdConfigTable).omit({
  id: true,
});
export const insertTimeclockEntrySchema = createInsertSchema(
  timeclockEntriesTable,
).omit({ id: true });

// Select schemas
export const selectUserSchema = createSelectSchema(usersTable);
export const selectAppointmentSchema = createSelectSchema(appointmentsTable);
export const selectInvoiceSchema = createSelectSchema(invoicesTable);
export const selectInterventionSheetSchema = createSelectSchema(
  interventionSheetsTable,
);
export const selectObdConfigSchema = createSelectSchema(obdConfigTable);
export const selectTimeclockEntrySchema = createSelectSchema(
  timeclockEntriesTable,
);

// Types
export type User = typeof usersTable.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Appointment = typeof appointmentsTable.$inferSelect;
export type InsertAppointment = z.infer<typeof insertAppointmentSchema>;
export type Invoice = typeof invoicesTable.$inferSelect;
export type InsertInvoice = z.infer<typeof insertInvoiceSchema>;
export type InterventionSheet = typeof interventionSheetsTable.$inferSelect;
export type InsertInterventionSheet = z.infer<
  typeof insertInterventionSheetSchema
>;
export type ObdConfig = typeof obdConfigTable.$inferSelect;
export type InsertObdConfig = z.infer<typeof insertObdConfigSchema>;
export type TimeclockEntry = typeof timeclockEntriesTable.$inferSelect;
export type InsertTimeclockEntry = z.infer<typeof insertTimeclockEntrySchema>;
