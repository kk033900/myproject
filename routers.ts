import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { z } from "zod";

export const appRouter = router({
  system: systemRouter,

  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // Fleet TMS Routers
  clients: router({
    list: protectedProcedure.query(async () => {
      const { getAllClients } = await import("./db");
      return getAllClients();
    }),
    getById: protectedProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => {
      const { getClientById } = await import("./db");
      return getClientById(input.id);
    }),
    create: protectedProcedure
      .input(
        z.object({
          clientName: z.string(),
          contractNo: z.string().optional(),
          contractDuration: z.string().optional(),
          paymentTerms: z.string().optional(),
          creditLimit: z.number().optional(),
          status: z.enum(["active", "inactive"]).optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { createClient } = await import("./db");
        return createClient(input);
      }),
    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          clientName: z.string().optional(),
          contractNo: z.string().optional(),
          contractDuration: z.string().optional(),
          paymentTerms: z.string().optional(),
          creditLimit: z.number().optional(),
          status: z.enum(["active", "inactive"]).optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        const { updateClient } = await import("./db");
        return updateClient(id, data);
      }),
    delete: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
      const { deleteClient } = await import("./db");
      return deleteClient(input.id);
    }),
  }),

  routes: router({
    list: protectedProcedure.query(async () => {
      const { getAllRoutes } = await import("./db");
      return getAllRoutes();
    }),
    getById: protectedProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => {
      const { getRouteById } = await import("./db");
      return getRouteById(input.id);
    }),
    create: protectedProcedure
      .input(
        z.object({
          routeCode: z.string(),
          clientId: z.number().optional(),
          origin: z.string(),
          destination: z.string(),
          distanceKm: z.number(),
          expectedTimeHours: z.number().optional(),
          routeType: z.enum(["one_way", "round_trip", "within_city"]),
          driverAllowanceLoaded: z.number(),
          driverAllowanceEmpty: z.number().optional(),
          notes: z.string().optional(),
          status: z.enum(["active", "inactive"]).optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { createRoute } = await import("./db");
        return createRoute(input);
      }),
    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          routeCode: z.string().optional(),
          clientId: z.number().optional(),
          origin: z.string().optional(),
          destination: z.string().optional(),
          distanceKm: z.number().optional(),
          expectedTimeHours: z.number().optional(),
          routeType: z.enum(["one_way", "round_trip", "within_city"]).optional(),
          driverAllowanceLoaded: z.number().optional(),
          driverAllowanceEmpty: z.number().optional(),
          notes: z.string().optional(),
          status: z.enum(["active", "inactive"]).optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        const { updateRoute } = await import("./db");
        return updateRoute(id, data);
      }),
    delete: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
      const { deleteRoute } = await import("./db");
      return deleteRoute(input.id);
    }),
  }),

  drivers: router({
    list: protectedProcedure.query(async () => {
      const { getAllDrivers } = await import("./db");
      return getAllDrivers();
    }),
    getById: protectedProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => {
      const { getDriverById } = await import("./db");
      return getDriverById(input.id);
    }),
    create: protectedProcedure
      .input(
        z.object({
          fullName: z.string(),
          nationality: z.string().optional(),
          licenseNo: z.string(),
          licenseExpiry: z.date().optional(),
          status: z.enum(["available", "on_trip", "on_leave", "inactive"]).optional(),
          performanceScore: z.number().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { createDriver } = await import("./db");
        return createDriver(input);
      }),
    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          fullName: z.string().optional(),
          nationality: z.string().optional(),
          licenseNo: z.string().optional(),
          licenseExpiry: z.date().optional(),
          status: z.enum(["available", "on_trip", "on_leave", "inactive"]).optional(),
          performanceScore: z.number().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        const { updateDriver } = await import("./db");
        return updateDriver(id, data);
      }),
    delete: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
      const { deleteDriver } = await import("./db");
      return deleteDriver(input.id);
    }),
  }),

  vehicles: router({
    list: protectedProcedure.query(async () => {
      const { getAllVehicles } = await import("./db");
      return getAllVehicles();
    }),
    getById: protectedProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => {
      const { getVehicleById } = await import("./db");
      return getVehicleById(input.id);
    }),
    create: protectedProcedure
      .input(
        z.object({
          plateNo: z.string(),
          model: z.string(),
          year: z.number().optional(),
          chassisNo: z.string().optional(),
          engineNo: z.string().optional(),
          status: z.enum(["available", "in_use", "maintenance", "inactive"]).optional(),
          assignedDriverId: z.number().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { createVehicle } = await import("./db");
        return createVehicle(input);
      }),
    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          plateNo: z.string().optional(),
          model: z.string().optional(),
          year: z.number().optional(),
          chassisNo: z.string().optional(),
          engineNo: z.string().optional(),
          status: z.enum(["available", "in_use", "maintenance", "inactive"]).optional(),
          assignedDriverId: z.number().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        const { updateVehicle } = await import("./db");
        return updateVehicle(id, data);
      }),
    delete: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
      const { deleteVehicle } = await import("./db");
      return deleteVehicle(input.id);
    }),
  }),

  trailers: router({
    list: protectedProcedure.query(async () => {
      const { getAllTrailers } = await import("./db");
      return getAllTrailers();
    }),
    getById: protectedProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => {
      const { getTrailerById } = await import("./db");
      return getTrailerById(input.id);
    }),
    create: protectedProcedure
      .input(
        z.object({
          plateNo: z.string(),
          chassisNo: z.string().optional(),
          trailerType: z.string().optional(),
          capacity: z.number().optional(),
          linkedVehicleId: z.number().optional(),
          status: z.enum(["available", "in_use", "maintenance", "inactive"]).optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { createTrailer } = await import("./db");
        return createTrailer(input);
      }),
    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          plateNo: z.string().optional(),
          chassisNo: z.string().optional(),
          trailerType: z.string().optional(),
          capacity: z.number().optional(),
          linkedVehicleId: z.number().optional(),
          status: z.enum(["available", "in_use", "maintenance", "inactive"]).optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        const { updateTrailer } = await import("./db");
        return updateTrailer(id, data);
      }),
    delete: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
      const { deleteTrailer } = await import("./db");
      return deleteTrailer(input.id);
    }),
  }),

  trips: router({
    list: protectedProcedure.query(async () => {
      const { getAllTrips } = await import("./db");
      return getAllTrips();
    }),
    getById: protectedProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => {
      const { getTripById } = await import("./db");
      return getTripById(input.id);
    }),
    create: protectedProcedure
      .input(
        z.object({
          tripCode: z.string(),
          routeId: z.number(),
          clientId: z.number(),
          driverId: z.number(),
          vehicleId: z.number(),
          trailerId: z.number().optional(),
          loadLocation: z.string().optional(),
          receiverName: z.string(),
          loadDate: z.date(),
          deliveryDate: z.date(),
          plannedQuantity: z.number().optional(),
          deliveredQuantity: z.number(),
          actualDistance: z.number().optional(),
          delayReason: z.string().optional(),
          tripType: z.enum(["fuel", "goods", "internal", "external", "empty"]),
          status: z.enum(["planned", "in_progress", "completed", "cancelled"]).optional(),
          podReceived: z.enum(["yes", "no", "pending"]).optional(),
          batchNo: z.string().optional(),
          notes: z.string().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { createTrip } = await import("./db");
        return createTrip(input);
      }),
    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          tripCode: z.string().optional(),
          routeId: z.number().optional(),
          clientId: z.number().optional(),
          driverId: z.number().optional(),
          vehicleId: z.number().optional(),
          trailerId: z.number().optional(),
          loadLocation: z.string().optional(),
          receiverName: z.string().optional(),
          loadDate: z.date().optional(),
          deliveryDate: z.date().optional(),
          plannedQuantity: z.number().optional(),
          deliveredQuantity: z.number().optional(),
          actualDistance: z.number().optional(),
          delayReason: z.string().optional(),
          tripType: z.enum(["fuel", "goods", "internal", "external", "empty"]).optional(),
          status: z.enum(["planned", "in_progress", "completed", "cancelled"]).optional(),
          podReceived: z.enum(["yes", "no", "pending"]).optional(),
          batchNo: z.string().optional(),
          notes: z.string().optional(),
          startDate: z.date().optional(),
          endDate: z.date().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        const { updateTrip } = await import("./db");
        return updateTrip(id, data);
      }),
    delete: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
      const { deleteTrip } = await import("./db");
      return deleteTrip(input.id);
    }),
  }),

  maintenances: router({
    list: protectedProcedure.query(async () => {
      const { getAllMaintenances } = await import("./db");
      return getAllMaintenances();
    }),
    getById: protectedProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => {
      const { getMaintenanceById } = await import("./db");
      return getMaintenanceById(input.id);
    }),
    create: protectedProcedure
      .input(
        z.object({
          assetType: z.enum(["vehicle", "trailer"]),
          assetId: z.number(),
          maintenanceDate: z.date(),
          maintenanceType: z.string().optional(),
          workshopName: z.string().optional(),
          cost: z.number().optional(),
          description: z.string().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { createMaintenance } = await import("./db");
        return createMaintenance(input);
      }),
    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          assetType: z.enum(["vehicle", "trailer"]).optional(),
          assetId: z.number().optional(),
          maintenanceDate: z.date().optional(),
          maintenanceType: z.string().optional(),
          workshopName: z.string().optional(),
          cost: z.number().optional(),
          description: z.string().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        const { updateMaintenance } = await import("./db");
        return updateMaintenance(id, data);
      }),
    delete: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
      const { deleteMaintenance } = await import("./db");
      return deleteMaintenance(input.id);
    }),
  }),

  fuels: router({
    list: protectedProcedure.query(async () => {
      const { getAllFuels } = await import("./db");
      return getAllFuels();
    }),
    getById: protectedProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => {
      const { getFuelById } = await import("./db");
      return getFuelById(input.id);
    }),
    create: protectedProcedure
      .input(
        z.object({
          date: z.date(),
          vehicleId: z.number(),
          driverId: z.number(),
          tripId: z.number().optional(),
          quantityLiters: z.number(),
          totalAmount: z.number(),
          station: z.string().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { createFuel } = await import("./db");
        return createFuel(input);
      }),
    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          date: z.date().optional(),
          vehicleId: z.number().optional(),
          driverId: z.number().optional(),
          tripId: z.number().optional(),
          quantityLiters: z.number().optional(),
          totalAmount: z.number().optional(),
          station: z.string().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        const { updateFuel } = await import("./db");
        return updateFuel(id, data);
      }),
    delete: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
      const { deleteFuel } = await import("./db");
      return deleteFuel(input.id);
    }),
  }),

  users: router({
    list: protectedProcedure.query(async () => {
      const { getAllUsers } = await import("./db");
      return getAllUsers();
    }),
    stats: protectedProcedure.query(async () => {
      const { getUserStats } = await import("./db");
      return getUserStats();
    }),
    updateRole: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          role: z.enum(["admin", "manager", "operator", "viewer"]),
        })
      )
      .mutation(async ({ input, ctx }) => {
        // Prevent users from changing their own role
        if (ctx.user && ctx.user.id === input.id) {
          throw new Error("You cannot change your own role");
        }
        const { updateUserRole } = await import("./db");
        return updateUserRole(input.id, input.role);
      }),
    updateStatus: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          status: z.enum(["active", "inactive", "suspended"]),
        })
      )
      .mutation(async ({ input, ctx }) => {
        // Prevent users from changing their own status
        if (ctx.user && ctx.user.id === input.id) {
          throw new Error("You cannot change your own status");
        }
        const { updateUserStatus } = await import("./db");
        return updateUserStatus(input.id, input.status);
      }),
  }),
});

export type AppRouter = typeof appRouter;
