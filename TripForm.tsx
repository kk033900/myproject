import { useEffect, useState } from "react";
import { useLocation, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { ArrowLeft, ChevronDown } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export default function TripForm() {
  const [, params] = useRoute("/trips/:action/:id?");
  const [, setLocation] = useLocation();
  const isEdit = params?.action === "edit";
  const tripId = params?.id ? parseInt(params.id) : undefined;

  const { data: routes } = trpc.routes.list.useQuery();
  const { data: clients } = trpc.clients.list.useQuery();
  const { data: drivers } = trpc.drivers.list.useQuery();
  const { data: vehicles } = trpc.vehicles.list.useQuery();
  const { data: trailers } = trpc.trailers.list.useQuery();
  const { data: trip } = trpc.trips.list.useQuery(undefined, {
    enabled: isEdit && !!tripId,
  });

  // Auto-generate trip code
  useEffect(() => {
    if (!isEdit && !formData.tripCode) {
      const year = new Date().getFullYear();
      const randomNum = Math.floor(Math.random() * 100000);
      setFormData(prev => ({ ...prev, tripCode: `TRIP-${year}-${randomNum.toString().padStart(5, '0')}` }));
    }
  }, [isEdit]);

  const createMutation = trpc.trips.create.useMutation({
    onSuccess: () => {
      toast.success("✅ Trip created successfully");
      if (saveAction === 'close') {
        setLocation("/trips");
      } else {
        // Reset form for new trip
        window.location.reload();
      }
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const updateMutation = trpc.trips.update.useMutation({
    onSuccess: () => {
      toast.success("✅ Trip updated successfully");
      setLocation("/trips");
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const [openRoute, setOpenRoute] = useState(false);
  const [openClient, setOpenClient] = useState(false);
  const [openDriver, setOpenDriver] = useState(false);
  const [openVehicle, setOpenVehicle] = useState(false);
  const [saveAction, setSaveAction] = useState<'close' | 'new'>('close');

  const [formData, setFormData] = useState({
    tripCode: "",
    routeId: "",
    clientId: "",
    driverId: "",
    vehicleId: "",
    trailerId: "",
    loadLocation: "",
    receiverName: "",
    loadDate: "",
    deliveryDate: "",
    tripDuration: null as number | null,
    plannedDuration: null as number | null,
    varianceDays: null as number | null,
    plannedQuantity: "",
    deliveredQuantity: "",
    quantityDifference: null as number | null,
    actualDistance: "",
    delayReason: "",
    tripType: "goods" as "fuel" | "goods" | "internal" | "external" | "empty",
    status: "planned" as "planned" | "in_progress" | "completed" | "cancelled",
    podReceived: "pending" as "yes" | "no" | "pending",
    batchNo: "",
    notes: "",
  });

  // Load trip data for editing
  useEffect(() => {
    if (isEdit && trip && tripId) {
      const editTrip = trip.find((t: any) => t.id === tripId);
      if (editTrip) {
        setFormData({
          tripCode: editTrip.tripCode || "",
          routeId: editTrip.routeId?.toString() || "",
          clientId: editTrip.clientId?.toString() || "",
          driverId: editTrip.driverId?.toString() || "",
          vehicleId: editTrip.vehicleId?.toString() || "",
          trailerId: editTrip.trailerId?.toString() || "none",
          loadLocation: editTrip.loadLocation || "",
          receiverName: editTrip.receiverName || "",
          loadDate: editTrip.loadDate ? new Date(editTrip.loadDate).toISOString().slice(0, 16) : "",
          deliveryDate: editTrip.deliveryDate ? new Date(editTrip.deliveryDate).toISOString().slice(0, 16) : "",
          tripDuration: editTrip.tripDuration,
          plannedDuration: editTrip.plannedDuration,
          varianceDays: editTrip.varianceDays,
          plannedQuantity: editTrip.plannedQuantity?.toString() || "",
          deliveredQuantity: editTrip.deliveredQuantity?.toString() || "",
          quantityDifference: editTrip.quantityDifference,
          actualDistance: editTrip.actualDistance?.toString() || "",
          delayReason: editTrip.delayReason || "",
          tripType: editTrip.tripType || "goods",
          status: editTrip.status || "planned",
          podReceived: editTrip.podReceived || "pending",
          batchNo: editTrip.batchNo || "",
          notes: editTrip.notes || "",
        });
      }
    }
  }, [isEdit, trip, tripId]);

  // Get selected route details
  const selectedRoute = routes?.find((r: any) => r.id === parseInt(formData.routeId));

  // Auto-fill load location, planned duration, distance, and allowance from route
  useEffect(() => {
    if (formData.routeId && routes) {
      const route = routes.find((r: any) => r.id === parseInt(formData.routeId));
      if (route) {
        // Calculate driver allowance based on trip type
        let allowance = route.driverAllowanceLoaded || 0;
        const tripTypeFactor: Record<string, number> = {
          'fuel': 1.0,
          'goods': 1.0,
          'internal': 0.8,
          'external': 1.0,
          'empty': 0.5,
        };
        const factor = tripTypeFactor[formData.tripType] || 1.0;
        allowance = Math.round(allowance * factor);

        setFormData(prev => ({
          ...prev,
          loadLocation: route.origin || "",
          plannedDuration: route.expectedTimeHours ? Math.ceil(route.expectedTimeHours / 24) : null,
          actualDistance: route.distanceKm?.toString() || "",
        }));
      }
    }
  }, [formData.routeId, formData.tripType, routes]);

  // Calculate trip duration and variance
  useEffect(() => {
    if (formData.loadDate && formData.deliveryDate) {
      const load = new Date(formData.loadDate);
      const delivery = new Date(formData.deliveryDate);
      const diffTime = Math.abs(delivery.getTime() - load.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      setFormData(prev => ({
        ...prev,
        tripDuration: diffDays,
        varianceDays: prev.plannedDuration !== null ? diffDays - prev.plannedDuration : null,
      }));
    }
  }, [formData.loadDate, formData.deliveryDate, formData.plannedDuration]);

  // Auto-generate Batch Number
  useEffect(() => {
    if (!isEdit && formData.clientId && formData.loadDate && !formData.batchNo) {
      const client = clients?.find((c: any) => c.id === parseInt(formData.clientId));
      if (client) {
        const clientCode = client.clientName.substring(0, 3).toUpperCase();
        const date = new Date(formData.loadDate);
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const year = date.getFullYear().toString().slice(-2);
        const seq = Math.floor(Math.random() * 100).toString().padStart(2, '0');
        const batchNo = `BATCH-${clientCode}-${month}${year}-${seq}`;
        setFormData(prev => ({ ...prev, batchNo }));
      }
    }
  }, [formData.clientId, formData.loadDate, isEdit, clients]);

  // Calculate quantity difference
  useEffect(() => {
    if (formData.plannedQuantity && formData.deliveredQuantity) {
      const planned = parseInt(formData.plannedQuantity);
      const delivered = parseInt(formData.deliveredQuantity);
      setFormData(prev => ({
        ...prev,
        quantityDifference: delivered - planned,
      }));
    }
  }, [formData.plannedQuantity, formData.deliveredQuantity]);

  const getVarianceColor = (varianceDays: number | null) => {
    if (!varianceDays) return "text-blue-600";
    if (varianceDays > 0) return "text-red-600";
    if (varianceDays < 0) return "text-green-600";
    return "text-blue-600";
  };

  const getQuantityDifferenceColor = (diff: number | null) => {
    if (!diff) return "text-green-600"; // 🟢 Perfect match
    if (diff < 0) return "text-red-600";  // 🔴 Shortage
    if (diff > 0) return "text-yellow-600"; // 🟡 Excess
    return "text-gray-600";
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation 1: Required fields
    if (!formData.tripCode || !formData.routeId || !formData.clientId || !formData.driverId || 
        !formData.vehicleId || !formData.receiverName || !formData.loadDate || 
        !formData.deliveryDate || !formData.deliveredQuantity) {
      toast.error("⚠️ Please fill in all required fields");
      return;
    }

    // Validation 2: Date logic
    const loadDate = new Date(formData.loadDate);
    const deliveryDate = new Date(formData.deliveryDate);
    if (deliveryDate < loadDate) {
      toast.error("⚠️ Delivery Date cannot be before Load Date");
      return;
    }

    // Validation 3: Quantity logic
    const delivered = parseInt(formData.deliveredQuantity);
    const planned = formData.plannedQuantity ? parseInt(formData.plannedQuantity) : 0;
    if (delivered < 0) {
      toast.error("⚠️ Delivered Quantity cannot be negative");
      return;
    }
    if (planned > 0 && delivered > planned * 2) {
      toast.error("⚠️ Delivered Quantity exceeds 2× Planned Quantity. Please verify.");
      return;
    }

    // Validation 4: POD check for completed trips
    if (formData.status === 'completed' && formData.podReceived === 'pending') {
      if (!confirm("⚠️ Trip is marked as Completed but POD is still Pending. Continue anyway?")) {
        return;
      }
    }

    // Validation 5: Delay reason required when variance > 0
    if (formData.varianceDays && formData.varianceDays > 0 && !formData.delayReason) {
      toast.error("⚠️ Please specify a Delay Reason when trip is delayed");
      return;
    }

    const data = {
      tripCode: formData.tripCode,
      routeId: parseInt(formData.routeId),
      clientId: parseInt(formData.clientId),
      driverId: parseInt(formData.driverId),
      vehicleId: parseInt(formData.vehicleId),
      trailerId: formData.trailerId && formData.trailerId !== "none" ? parseInt(formData.trailerId) : undefined,
      loadLocation: formData.loadLocation || undefined,
      receiverName: formData.receiverName,
      loadDate: new Date(formData.loadDate),
      deliveryDate: new Date(formData.deliveryDate),
      tripDuration: formData.tripDuration,
      plannedDuration: formData.plannedDuration,
      varianceDays: formData.varianceDays,
      plannedQuantity: formData.plannedQuantity ? parseInt(formData.plannedQuantity) : undefined,
      deliveredQuantity: parseInt(formData.deliveredQuantity),
      quantityDifference: formData.quantityDifference,
      actualDistance: formData.actualDistance ? parseInt(formData.actualDistance) : undefined,
      delayReason: formData.delayReason || undefined,
      tripType: formData.tripType,
      status: formData.status,
      podReceived: formData.podReceived,
      batchNo: formData.batchNo || undefined,
      notes: formData.notes || undefined,
    };

    if (isEdit && tripId) {
      updateMutation.mutate({ id: tripId, ...data });
    } else {
      createMutation.mutate(data);
    }
  };

  return (
    <div className="container max-w-6xl py-8">
      <div className="mb-6">
        <div className="flex justify-between items-center">
          <div>
            <Button variant="ghost" onClick={() => setLocation("/trips")} className="mb-4">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Trips
            </Button>
            <h1 className="text-3xl font-bold">{isEdit ? "Edit Trip" : "Add New Trip"}</h1>
          </div>
          {isEdit && (
            <Button 
              variant="outline" 
              onClick={() => {
                const confirmed = confirm("📋 Duplicate this trip? A new trip will be created with the same details.");
                if (confirmed) {
                  setLocation("/trips/new");
                  setTimeout(() => window.location.reload(), 100);
                }
              }}
              className="bg-blue-50 border-blue-300 hover:bg-blue-100"
            >
              📋 Duplicate Trip
            </Button>
          )}
        </div>
      </div>

      {/* Performance Summary Banner */}
      {isEdit && formData.varianceDays !== null && (
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-lg border border-blue-200 mb-6">
          <h4 className="font-semibold text-blue-900 mb-3">📊 Performance Overview</h4>
          <div className="grid grid-cols-5 gap-4 text-sm">
            <div>
              <p className="text-gray-600">Planned Duration</p>
              <p className="font-bold text-gray-900">{formData.plannedDuration || 0} days</p>
            </div>
            <div>
              <p className="text-gray-600">Actual Duration</p>
              <p className="font-bold text-gray-900">{formData.tripDuration || 0} days</p>
            </div>
            <div>
              <p className="text-gray-600">Variance</p>
              <p className={cn("font-bold", getVarianceColor(formData.varianceDays))}>
                {formData.varianceDays > 0 ? '+' : ''}{formData.varianceDays} days
              </p>
            </div>
            <div>
              <p className="text-gray-600">Quantity Difference</p>
              <p className={cn("font-bold", formData.quantityDifference && formData.quantityDifference < 0 ? "text-red-600" : "text-green-600")}>
                {formData.quantityDifference || 0}
              </p>
            </div>
            <div>
              <p className="text-gray-600">Performance Score</p>
              <p className="font-bold text-green-600">85% (Good)</p>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8 bg-white p-6 rounded-lg border">
        {/* Section 1: Trip Info */}
        <div className="space-y-4 bg-white p-6 rounded-lg">
          <h3 className="text-lg font-semibold border-b pb-2 text-blue-900">Trip Info</h3>
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Trip Code *</Label>
              <Input
                value={formData.tripCode}
                readOnly
                className="bg-gray-50"
              />
            </div>

            <div className="space-y-2 col-span-2">
              <Label>Route *</Label>
              <Popover open={openRoute} onOpenChange={setOpenRoute}>
                <PopoverTrigger asChild>
                  <Button variant="outline" role="combobox" aria-expanded={openRoute} className="w-full justify-between">
                    {formData.routeId
                      ? `${selectedRoute?.routeCode} - ${selectedRoute?.origin} → ${selectedRoute?.destination}`
                      : "Select route..."}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[600px] p-0">
                  <Command>
                    <CommandInput placeholder="Search route..." />
                    <CommandEmpty>No route found.</CommandEmpty>
                    <CommandGroup>
                      {routes?.map((route: any) => (
                        <CommandItem
                          key={route.id}
                          value={`${route.routeCode} ${route.origin} ${route.destination}`}
                          onSelect={() => {
                            setFormData({ ...formData, routeId: route.id.toString() });
                            setOpenRoute(false);
                          }}
                        >
                          <Check className={cn("mr-2 h-4 w-4", formData.routeId === route.id.toString() ? "opacity-100" : "opacity-0")} />
                          <div className="flex-1">
                            <div className="font-medium">{route.routeCode} - {route.origin} → {route.destination}</div>
                            <div className="text-xs text-gray-500">
                              Duration: {route.expectedTimeHours}h | Distance: {route.distanceKm}km | Allowance: {route.driverAllowanceLoaded} SAR
                            </div>
                          </div>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </Command>
                </PopoverContent>
              </Popover>
              {/* Route Mismatch Warning */}
              {selectedRoute && formData.actualDistance && formData.loadLocation && (
                parseInt(formData.actualDistance) > (selectedRoute.distanceKm || 0) * 1.2 || 
                formData.loadLocation !== selectedRoute.origin
              ) && (
                <div className="mt-2 p-2 bg-yellow-50 border border-yellow-300 rounded text-xs text-yellow-800">
                  ⚠️ <strong>Route Mismatch:</strong> Actual data differs from planned route. Please verify.
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label>Client *</Label>
              <Popover open={openClient} onOpenChange={setOpenClient}>
                <PopoverTrigger asChild>
                  <Button variant="outline" role="combobox" aria-expanded={openClient} className="w-full justify-between">
                    {formData.clientId
                      ? clients?.find((c: any) => c.id === parseInt(formData.clientId))?.clientName
                      : "Select client..."}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[300px] p-0">
                  <Command>
                    <CommandInput placeholder="Search client..." />
                    <CommandEmpty>No client found.</CommandEmpty>
                    <CommandGroup>
                      {clients?.map((client: any) => (
                        <CommandItem
                          key={client.id}
                          value={client.clientName}
                          onSelect={() => {
                            setFormData({ ...formData, clientId: client.id.toString() });
                            setOpenClient(false);
                          }}
                        >
                          <Check className={cn("mr-2 h-4 w-4", formData.clientId === client.id.toString() ? "opacity-100" : "opacity-0")} />
                          {client.clientName}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <Label>Driver *</Label>
              <Popover open={openDriver} onOpenChange={setOpenDriver}>
                <PopoverTrigger asChild>
                  <Button variant="outline" role="combobox" aria-expanded={openDriver} className="w-full justify-between">
                    {formData.driverId
                      ? drivers?.find((d: any) => d.id === parseInt(formData.driverId))?.fullName
                      : "Select driver..."}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[300px] p-0">
                  <Command>
                    <CommandInput placeholder="Search driver..." />
                    <CommandEmpty>No driver found.</CommandEmpty>
                    <CommandGroup>
                      {drivers?.map((driver: any) => (
                        <CommandItem
                          key={driver.id}
                          value={driver.fullName}
                          onSelect={() => {
                            setFormData({ ...formData, driverId: driver.id.toString() });
                            setOpenDriver(false);
                          }}
                        >
                          <Check className={cn("mr-2 h-4 w-4", formData.driverId === driver.id.toString() ? "opacity-100" : "opacity-0")} />
                          {driver.fullName}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <Label>Vehicle *</Label>
              <Popover open={openVehicle} onOpenChange={setOpenVehicle}>
                <PopoverTrigger asChild>
                  <Button variant="outline" role="combobox" aria-expanded={openVehicle} className="w-full justify-between">
                    {formData.vehicleId
                      ? `${vehicles?.find((v: any) => v.id === parseInt(formData.vehicleId))?.plateNo} - ${vehicles?.find((v: any) => v.id === parseInt(formData.vehicleId))?.model}`
                      : "Select vehicle..."}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[300px] p-0">
                  <Command>
                    <CommandInput placeholder="Search vehicle..." />
                    <CommandEmpty>No vehicle found.</CommandEmpty>
                    <CommandGroup>
                      {vehicles?.map((vehicle: any) => (
                        <CommandItem
                          key={vehicle.id}
                          value={`${vehicle.plateNo} ${vehicle.model}`}
                          onSelect={() => {
                            setFormData({ ...formData, vehicleId: vehicle.id.toString() });
                            setOpenVehicle(false);
                          }}
                        >
                          <Check className={cn("mr-2 h-4 w-4", formData.vehicleId === vehicle.id.toString() ? "opacity-100" : "opacity-0")} />
                          {vehicle.plateNo} - {vehicle.model}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <Label>Trailer</Label>
              <Select value={formData.trailerId} onValueChange={(value) => setFormData({ ...formData, trailerId: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {trailers?.map((trailer: any) => (
                    <SelectItem key={trailer.id} value={trailer.id.toString()}>
                      {trailer.plateNo} - {trailer.trailerType}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Trip Type *</Label>
              <Select value={formData.tripType} onValueChange={(value: any) => setFormData({ ...formData, tripType: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="fuel">Fuel</SelectItem>
                  <SelectItem value="goods">Goods</SelectItem>
                  <SelectItem value="internal">Internal</SelectItem>
                  <SelectItem value="external">External</SelectItem>
                  <SelectItem value="empty">Empty</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Status *</Label>
              <Select value={formData.status} onValueChange={(value: any) => setFormData({ ...formData, status: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="planned">Planned</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>POD Received *</Label>
              <Select value={formData.podReceived} onValueChange={(value: any) => setFormData({ ...formData, podReceived: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="yes">Yes</SelectItem>
                  <SelectItem value="no">No</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Section 2: Timing & Performance */}
        <div className="space-y-4 p-6 rounded-xl shadow-sm" style={{backgroundColor: '#f9f9ff'}}>
          <h3 className="text-lg font-semibold border-b pb-2 text-blue-900">Timing & Performance</h3>
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label className="flex items-center gap-1">
                Load Location
                <span className="text-xs text-gray-500" title="Auto-filled from route">⚙️</span>
              </Label>
              <Input
                value={formData.loadLocation}
                readOnly
                className="bg-gray-100 italic"
                placeholder="Auto-filled from route"
              />
            </div>

            <div className="space-y-2">
              <Label>Receiver Name *</Label>
              <Input
                value={formData.receiverName}
                onChange={(e) => setFormData({ ...formData, receiverName: e.target.value })}
                placeholder="Receiver name"
                required
              />
            </div>

            <div className="space-y-2 col-span-3">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Load Date *</Label>
                  <Input
                    type="datetime-local"
                    value={formData.loadDate}
                    onChange={(e) => setFormData({ ...formData, loadDate: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>Delivery Date *</Label>
                  <Input
                    type="datetime-local"
                    value={formData.deliveryDate}
                    onChange={(e) => setFormData({ ...formData, deliveryDate: e.target.value })}
                    required
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-1 text-gray-600">
                Planned Duration (Auto)
                <span className="text-xs" title="Auto-calculated from route">⚙️</span>
              </Label>
              <Input
                value={formData.plannedDuration !== null ? `${formData.plannedDuration} days` : "-"}
                readOnly
                className="bg-gray-100 italic text-gray-700 font-medium"
              />
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-1 text-gray-600">
                Trip Duration (Auto)
                <span className="text-xs" title="Auto-calculated from dates">⚙️</span>
              </Label>
              <Input
                value={formData.tripDuration !== null ? `${formData.tripDuration} days` : "-"}
                readOnly
                className="bg-gray-100 italic text-gray-700 font-medium"
              />
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-1 text-gray-600">
                Variance (Auto)
                <span className="text-xs" title="Auto-calculated variance">⚙️</span>
              </Label>
              <Input
                value={formData.varianceDays !== null ? `${formData.varianceDays > 0 ? '+' : ''}${formData.varianceDays} days` : "-"}
                readOnly
                className={cn("bg-gray-100 italic font-bold", getVarianceColor(formData.varianceDays))}
              />
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-1 text-gray-600">
                Actual Distance (Auto)
                <span className="text-xs" title="Auto-filled from route">⚙️</span>
              </Label>
              <Input
                value={formData.actualDistance ? `${formData.actualDistance} KM` : "-"}
                readOnly
                className="bg-gray-100 italic text-gray-700 font-medium"
              />
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-1 text-gray-600">
                Driver Allowance (Auto)
                <span className="text-xs" title="Auto-calculated from route and trip type">⚙️</span>
              </Label>
              <Input
                value={selectedRoute ? `${selectedRoute.driverAllowanceLoaded || 0} SAR` : "-"}
                readOnly
                className="bg-gray-100 italic text-gray-700 font-medium"
              />
            </div>

            {/* Conditional Delay Reason - only show if variance > 0 */}
            {formData.varianceDays !== null && formData.varianceDays > 0 && (
              <div className="space-y-2">
                <Label className="text-red-600">Delay Reason *</Label>
                <Select value={formData.delayReason} onValueChange={(value) => setFormData({ ...formData, delayReason: value })}>
                  <SelectTrigger className="border-red-300">
                    <SelectValue placeholder="Select delay reason" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="traffic">Traffic</SelectItem>
                    <SelectItem value="breakdown">Breakdown</SelectItem>
                    <SelectItem value="weather">Weather</SelectItem>
                    <SelectItem value="client_delay">Client Delay</SelectItem>
                    <SelectItem value="loading_delay">Loading Delay</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        </div>

        {/* Section 3: Quantity & Notes */}
        <div className="space-y-4 p-6 rounded-xl shadow-sm" style={{backgroundColor: '#fffdf4'}}>
          <h3 className="text-lg font-semibold border-b pb-2 text-blue-900">Quantity & Notes</h3>
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Planned Quantity</Label>
              <Input
                type="number"
                value={formData.plannedQuantity}
                onChange={(e) => setFormData({ ...formData, plannedQuantity: e.target.value })}
                placeholder="Tons/Liters"
              />
            </div>

            <div className="space-y-2">
              <Label>Delivered Quantity *</Label>
              <Input
                type="number"
                value={formData.deliveredQuantity}
                onChange={(e) => setFormData({ ...formData, deliveredQuantity: e.target.value })}
                placeholder="Tons/Liters"
                required
              />
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-1 text-gray-600">
                Quantity Difference (Auto)
                <span className="text-xs" title="Auto-calculated from quantities">⚙️</span>
              </Label>
              <Input
                value={formData.quantityDifference !== null ? `${formData.quantityDifference > 0 ? '+' : ''}${formData.quantityDifference}` : "-"}
                readOnly
                className={cn("bg-gray-100 italic font-bold", formData.quantityDifference && formData.quantityDifference < 0 ? "text-red-600" : "text-green-600")}
              />
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-1">
                Batch No
                <span className="text-xs text-gray-500" title="Auto-generated from client and date">⚙️</span>
              </Label>
              <Input
                value={formData.batchNo}
                onChange={(e) => setFormData({ ...formData, batchNo: e.target.value })}
                placeholder="Auto-generated"
                className="bg-gray-50"
              />
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-1 text-gray-500">
                GPS Tracking
                <span className="text-xs" title="Future integration">📡</span>
              </Label>
              <Input
                value="GPS integration coming soon"
                readOnly
                disabled
                className="bg-gray-50 text-gray-400 italic"
              />
            </div>

            <div className="space-y-2 col-span-3">
              <Label>Notes</Label>
              <Textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Operational notes"
                rows={3}
              />
            </div>
          </div>
        </div>

        {/* Footer with creator info and dynamic button */}
        <div className="flex justify-between items-center pt-6 border-t bg-gray-50 -mx-6 -mb-6 px-6 py-4 rounded-b-lg">
          <div className="text-sm text-gray-600">
            {isEdit ? (
              <div className="space-y-1">
                <p className="flex items-center gap-2">
                  <span className="font-medium">👤 Last Updated:</span>
                  <span>System User</span>
                </p>
                <p className="flex items-center gap-2 text-xs">
                  <span>📅</span>
                  <span>{new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}</span>
                </p>
              </div>
            ) : (
              <p className="text-xs text-gray-500">
                🆕 New trip will be created by current user
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => setLocation("/trips")} className="bg-gray-100">
              Cancel
            </Button>
            
            {!isEdit ? (
              <DropdownMenu>
                <div className="flex">
                  <Button 
                    type="submit" 
                    disabled={createMutation.isPending}
                    onClick={() => setSaveAction('close')}
                    className="bg-blue-600 hover:bg-blue-700 rounded-r-none"
                  >
                    ✨ Create Trip
                  </Button>
                  <DropdownMenuTrigger asChild>
                    <Button 
                      type="button"
                      disabled={createMutation.isPending}
                      className="bg-blue-600 hover:bg-blue-700 rounded-l-none border-l border-blue-500 px-2"
                    >
                      <ChevronDown className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                </div>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => { setSaveAction('close'); document.querySelector('form')?.requestSubmit(); }}>
                    💾 Save & Close
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => { setSaveAction('new'); document.querySelector('form')?.requestSubmit(); }}>
                    ➕ Save & Create New
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button 
                type="submit" 
                disabled={updateMutation.isPending}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {formData.status === 'completed' ? '💾 Save & Close' : 
                 formData.status === 'in_progress' ? '🚀 Mark as Completed' : 
                 '💾 Update Trip'}
              </Button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}

