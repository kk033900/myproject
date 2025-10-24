import { int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["admin", "manager", "operator", "viewer"]).default("viewer").notNull(),
  status: mysqlEnum("status", ["active", "inactive", "suspended"]).default("active").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// Fleet TMS Tables

// Client Master
export const clients = mysqlTable("clients", {
  id: int("id").autoincrement().primaryKey(),
  clientName: varchar("clientName", { length: 255 }).notNull(),
  contractNo: varchar("contractNo", { length: 100 }),
  contractDuration: varchar("contractDuration", { length: 100 }),
  paymentTerms: text("paymentTerms"),
  creditLimit: int("creditLimit"),
  status: mysqlEnum("status", ["active", "inactive"]).default("active").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Client = typeof clients.$inferSelect;
export type InsertClient = typeof clients.$inferInsert;

// Route Master
export const routes = mysqlTable("routes", {
  id: int("id").autoincrement().primaryKey(),
  routeCode: varchar("routeCode", { length: 100 }).notNull().unique(),
  clientId: int("clientId"),
  origin: varchar("origin", { length: 255 }).notNull(),
  destination: varchar("destination", { length: 255 }).notNull(),
  distanceKm: int("distanceKm").notNull(),
  expectedTimeHours: int("expectedTimeHours"),
  routeType: mysqlEnum("routeType", ["one_way", "round_trip", "within_city"]).notNull(),
  driverAllowanceLoaded: int("driverAllowanceLoaded").notNull(),
  driverAllowanceEmpty: int("driverAllowanceEmpty"),
  notes: text("notes"),
  status: mysqlEnum("status", ["active", "inactive"]).default("active").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Route = typeof routes.$inferSelect;
export type InsertRoute = typeof routes.$inferInsert;

// Driver Master
export const drivers = mysqlTable("drivers", {
  id: int("id").autoincrement().primaryKey(),
  fullName: varchar("fullName", { length: 255 }).notNull(),
  nationality: varchar("nationality", { length: 100 }),
  licenseNo: varchar("licenseNo", { length: 100 }).notNull(),
  licenseExpiry: timestamp("licenseExpiry"),
  status: mysqlEnum("status", ["available", "on_trip", "on_leave", "inactive"]).default("available").notNull(),
  performanceScore: int("performanceScore").default(100),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Driver = typeof drivers.$inferSelect;
export type InsertDriver = typeof drivers.$inferInsert;

// Vehicle Master
export const vehicles = mysqlTable("vehicles", {
  id: int("id").autoincrement().primaryKey(),
  plateNo: varchar("plateNo", { length: 100 }).notNull().unique(),
  model: varchar("model", { length: 255 }).notNull(),
  year: int("year"),
  chassisNo: varchar("chassisNo", { length: 100 }),
  engineNo: varchar("engineNo", { length: 100 }),
  status: mysqlEnum("status", ["available", "in_use", "maintenance", "inactive"]).default("available").notNull(),
  assignedDriverId: int("assignedDriverId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Vehicle = typeof vehicles.$inferSelect;
export type InsertVehicle = typeof vehicles.$inferInsert;

// Trailer Master
export const trailers = mysqlTable("trailers", {
  id: int("id").autoincrement().primaryKey(),
  plateNo: varchar("plateNo", { length: 100 }).notNull().unique(),
  chassisNo: varchar("chassisNo", { length: 100 }),
  trailerType: varchar("trailerType", { length: 100 }),
  capacity: int("capacity"),
  linkedVehicleId: int("linkedVehicleId"),
  status: mysqlEnum("status", ["available", "in_use", "maintenance", "inactive"]).default("available").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Trailer = typeof trailers.$inferSelect;
export type InsertTrailer = typeof trailers.$inferInsert;

// Trip Master
export const trips = mysqlTable("trips", {
  id: int("id").autoincrement().primaryKey(),
  tripCode: varchar("tripCode", { length: 20 }).notNull().unique(),
  routeId: int("routeId").notNull(),
  clientId: int("clientId").notNull(),
  driverId: int("driverId").notNull(),
  vehicleId: int("vehicleId").notNull(),
  trailerId: int("trailerId"),
  loadLocation: varchar("loadLocation", { length: 100 }),
  receiverName: varchar("receiverName", { length: 100 }).notNull(),
  loadDate: timestamp("loadDate").notNull(),
  deliveryDate: timestamp("deliveryDate").notNull(),
  tripDuration: int("tripDuration"),
  plannedDuration: int("plannedDuration"),
  varianceDays: int("varianceDays"),
  plannedQuantity: int("plannedQuantity"),
  deliveredQuantity: int("deliveredQuantity").notNull(),
  quantityDifference: int("quantityDifference"),
  actualDistance: int("actualDistance"),
  performanceScore: int("performanceScore"),
  delayReason: varchar("delayReason", { length: 100 }),
  tripType: mysqlEnum("tripType", ["fuel", "goods", "internal", "external", "empty"]).notNull(),
  status: mysqlEnum("status", ["planned", "in_progress", "completed", "cancelled"]).default("planned").notNull(),
  podReceived: mysqlEnum("podReceived", ["yes", "no", "pending"]).default("pending").notNull(),
  batchNo: varchar("batchNo", { length: 20 }),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Trip = typeof trips.$inferSelect;
export type InsertTrip = typeof trips.$inferInsert;

// Maintenance Master
export const maintenances = mysqlTable("maintenances", {
  id: int("id").autoincrement().primaryKey(),
  assetType: mysqlEnum("assetType", ["vehicle", "trailer"]).notNull(),
  assetId: int("assetId").notNull(),
  maintenanceDate: timestamp("maintenanceDate").notNull(),
  maintenanceType: varchar("maintenanceType", { length: 100 }),
  workshopName: varchar("workshopName", { length: 255 }),
  cost: int("cost"),
  description: text("description"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Maintenance = typeof maintenances.$inferSelect;
export type InsertMaintenance = typeof maintenances.$inferInsert;

// Fuel Master
export const fuels = mysqlTable("fuels", {
  id: int("id").autoincrement().primaryKey(),
  date: timestamp("date").notNull(),
  vehicleId: int("vehicleId").notNull(),
  driverId: int("driverId").notNull(),
  tripId: int("tripId"),
  quantityLiters: int("quantityLiters").notNull(),
  totalAmount: int("totalAmount").notNull(),
  station: varchar("station", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Fuel = typeof fuels.$inferSelect;
export type InsertFuel = typeof fuels.$inferInsert;