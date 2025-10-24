import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// User queries
export async function getAllUsers() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(users);
}

export async function getUserStats() {
  const db = await getDb();
  if (!db) return { total: 0, active: 0, inactive: 0, suspended: 0, admins: 0, managers: 0, operators: 0, viewers: 0 };
  
  const allUsers = await db.select().from(users);
  
  return {
    total: allUsers.length,
    active: allUsers.filter(u => u.status === 'active').length,
    inactive: allUsers.filter(u => u.status === 'inactive').length,
    suspended: allUsers.filter(u => u.status === 'suspended').length,
    admins: allUsers.filter(u => u.role === 'admin').length,
    managers: allUsers.filter(u => u.role === 'manager').length,
    operators: allUsers.filter(u => u.role === 'operator').length,
    viewers: allUsers.filter(u => u.role === 'viewer').length,
  };
}

export async function updateUserRole(userId: number, role: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(users).set({ role: role as any }).where(eq(users.id, userId));
  return { success: true };
}

export async function updateUserStatus(userId: number, status: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(users).set({ status: status as any }).where(eq(users.id, userId));
  return { success: true };
}

// Fleet TMS Query Helpers

// Client queries
export async function getAllClients() {
  const db = await getDb();
  if (!db) return [];
  const { clients } = await import("../drizzle/schema");
  return db.select().from(clients);
}

export async function getClientById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const { clients } = await import("../drizzle/schema");
  const result = await db.select().from(clients).where(eq(clients.id, id)).limit(1);
  return result[0];
}

export async function createClient(data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { clients } = await import("../drizzle/schema");
  const result = await db.insert(clients).values(data);
  return result;
}

export async function updateClient(id: number, data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { clients } = await import("../drizzle/schema");
  await db.update(clients).set(data).where(eq(clients.id, id));
}

export async function deleteClient(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { clients } = await import("../drizzle/schema");
  await db.delete(clients).where(eq(clients.id, id));
}

// Route queries
export async function getAllRoutes() {
  const db = await getDb();
  if (!db) return [];
  const { routes } = await import("../drizzle/schema");
  return db.select().from(routes);
}

export async function getRouteById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const { routes } = await import("../drizzle/schema");
  const result = await db.select().from(routes).where(eq(routes.id, id)).limit(1);
  return result[0];
}

export async function createRoute(data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { routes } = await import("../drizzle/schema");
  const result = await db.insert(routes).values(data);
  return result;
}

export async function updateRoute(id: number, data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { routes } = await import("../drizzle/schema");
  await db.update(routes).set(data).where(eq(routes.id, id));
}

export async function deleteRoute(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { routes } = await import("../drizzle/schema");
  await db.delete(routes).where(eq(routes.id, id));
}

// Driver queries
export async function getAllDrivers() {
  const db = await getDb();
  if (!db) return [];
  const { drivers } = await import("../drizzle/schema");
  return db.select().from(drivers);
}

export async function getDriverById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const { drivers } = await import("../drizzle/schema");
  const result = await db.select().from(drivers).where(eq(drivers.id, id)).limit(1);
  return result[0];
}

export async function createDriver(data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { drivers } = await import("../drizzle/schema");
  const result = await db.insert(drivers).values(data);
  return result;
}

export async function updateDriver(id: number, data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { drivers } = await import("../drizzle/schema");
  await db.update(drivers).set(data).where(eq(drivers.id, id));
}

export async function deleteDriver(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { drivers } = await import("../drizzle/schema");
  await db.delete(drivers).where(eq(drivers.id, id));
}

// Vehicle queries
export async function getAllVehicles() {
  const db = await getDb();
  if (!db) return [];
  const { vehicles } = await import("../drizzle/schema");
  return db.select().from(vehicles);
}

export async function getVehicleById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const { vehicles } = await import("../drizzle/schema");
  const result = await db.select().from(vehicles).where(eq(vehicles.id, id)).limit(1);
  return result[0];
}

export async function createVehicle(data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { vehicles } = await import("../drizzle/schema");
  const result = await db.insert(vehicles).values(data);
  return result;
}

export async function updateVehicle(id: number, data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { vehicles } = await import("../drizzle/schema");
  await db.update(vehicles).set(data).where(eq(vehicles.id, id));
}

export async function deleteVehicle(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { vehicles } = await import("../drizzle/schema");
  await db.delete(vehicles).where(eq(vehicles.id, id));
}

// Trailer queries
export async function getAllTrailers() {
  const db = await getDb();
  if (!db) return [];
  const { trailers } = await import("../drizzle/schema");
  return db.select().from(trailers);
}

export async function getTrailerById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const { trailers } = await import("../drizzle/schema");
  const result = await db.select().from(trailers).where(eq(trailers.id, id)).limit(1);
  return result[0];
}

export async function createTrailer(data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { trailers } = await import("../drizzle/schema");
  const result = await db.insert(trailers).values(data);
  return result;
}

export async function updateTrailer(id: number, data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { trailers } = await import("../drizzle/schema");
  await db.update(trailers).set(data).where(eq(trailers.id, id));
}

export async function deleteTrailer(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { trailers } = await import("../drizzle/schema");
  await db.delete(trailers).where(eq(trailers.id, id));
}

// Trip queries
export async function getAllTrips() {
  const db = await getDb();
  if (!db) return [];
  const { trips } = await import("../drizzle/schema");
  return db.select().from(trips);
}

export async function getTripById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const { trips } = await import("../drizzle/schema");
  const result = await db.select().from(trips).where(eq(trips.id, id)).limit(1);
  return result[0];
}

export async function createTrip(data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { trips } = await import("../drizzle/schema");
  const result = await db.insert(trips).values(data);
  return result;
}

export async function updateTrip(id: number, data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { trips } = await import("../drizzle/schema");
  await db.update(trips).set(data).where(eq(trips.id, id));
}

export async function deleteTrip(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { trips } = await import("../drizzle/schema");
  await db.delete(trips).where(eq(trips.id, id));
}

// Maintenance queries
export async function getAllMaintenances() {
  const db = await getDb();
  if (!db) return [];
  const { maintenances } = await import("../drizzle/schema");
  return db.select().from(maintenances);
}

export async function getMaintenanceById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const { maintenances } = await import("../drizzle/schema");
  const result = await db.select().from(maintenances).where(eq(maintenances.id, id)).limit(1);
  return result[0];
}

export async function createMaintenance(data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { maintenances } = await import("../drizzle/schema");
  const result = await db.insert(maintenances).values(data);
  return result;
}

export async function updateMaintenance(id: number, data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { maintenances } = await import("../drizzle/schema");
  await db.update(maintenances).set(data).where(eq(maintenances.id, id));
}

export async function deleteMaintenance(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { maintenances } = await import("../drizzle/schema");
  await db.delete(maintenances).where(eq(maintenances.id, id));
}

// Fuel queries
export async function getAllFuels() {
  const db = await getDb();
  if (!db) return [];
  const { fuels } = await import("../drizzle/schema");
  return db.select().from(fuels);
}

export async function getFuelById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const { fuels } = await import("../drizzle/schema");
  const result = await db.select().from(fuels).where(eq(fuels.id, id)).limit(1);
  return result[0];
}

export async function createFuel(data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { fuels } = await import("../drizzle/schema");
  const result = await db.insert(fuels).values(data);
  return result;
}

export async function updateFuel(id: number, data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { fuels } = await import("../drizzle/schema");
  await db.update(fuels).set(data).where(eq(fuels.id, id));
}

export async function deleteFuel(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { fuels } = await import("../drizzle/schema");
  await db.delete(fuels).where(eq(fuels.id, id));
}
