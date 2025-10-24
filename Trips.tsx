import { useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Plus, Pencil, Trash2, Eye, Download, Search, Filter } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function Trips() {
  const [, setLocation] = useLocation();
  
  // Filters state
  const [searchCode, setSearchCode] = useState("");
  const [filterClient, setFilterClient] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterDriver, setFilterDriver] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  
  // View details modal
  const [viewTrip, setViewTrip] = useState<any>(null);
  
  // Sorting
  const [sortBy, setSortBy] = useState<string>("");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  
  const { data: trips, isLoading, refetch } = trpc.trips.list.useQuery();
  const { data: routes } = trpc.routes.list.useQuery();
  const { data: clients } = trpc.clients.list.useQuery();
  const { data: drivers } = trpc.drivers.list.useQuery();
  const { data: vehicles } = trpc.vehicles.list.useQuery();

  const deleteMutation = trpc.trips.delete.useMutation({
    onSuccess: () => {
      toast.success("Trip deleted successfully");
      refetch();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this trip?")) {
      deleteMutation.mutate({ id });
    }
  };

  // Calculate performance score
  const calculatePerformance = (trip: any): number => {
    if (!trip.varianceDays || !trip.quantityDifference) return 100;
    
    const timeScore = Math.max(0, 100 - Math.abs(trip.varianceDays) * 10);
    const qtyScore = trip.quantityDifference === 0 ? 100 : Math.max(0, 100 - Math.abs(trip.quantityDifference) * 5);
    
    return Math.round((timeScore + qtyScore) / 2);
  };

  const getPerformanceColor = (score: number) => {
    if (score >= 90) return "text-green-600 bg-green-50";
    if (score >= 70) return "text-yellow-600 bg-yellow-50";
    return "text-red-600 bg-red-50";
  };

  const getVarianceColor = (varianceDays: number | null) => {
    if (!varianceDays || varianceDays === 0) return "text-blue-600 font-semibold";
    if (varianceDays > 0) return "text-red-600 font-semibold";
    return "text-green-600 font-semibold";
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-50 border-l-4 border-green-500';
      case 'in_progress': return 'bg-blue-50 border-l-4 border-blue-500';
      case 'cancelled': return 'bg-gray-50 border-l-4 border-gray-400';
      default: return 'bg-yellow-50 border-l-4 border-yellow-500';
    }
  };

  const getStatusBadge = (status: string) => {
    const colors = {
      completed: 'bg-green-100 text-green-800',
      in_progress: 'bg-blue-100 text-blue-800',
      cancelled: 'bg-gray-100 text-gray-800',
      planned: 'bg-yellow-100 text-yellow-800',
    };
    return colors[status as keyof typeof colors] || colors.planned;
  };

  // Filter trips
  const filteredTrips = trips?.filter((trip: any) => {
    if (searchCode && !trip.tripCode.toLowerCase().includes(searchCode.toLowerCase())) return false;
    if (filterClient && filterClient !== "all" && trip.clientId !== parseInt(filterClient)) return false;
    if (filterStatus && filterStatus !== "all" && trip.status !== filterStatus) return false;
    if (filterDriver && filterDriver !== "all" && trip.driverId !== parseInt(filterDriver)) return false;
    return true;
  });

  // Sort trips
  const sortedTrips = filteredTrips?.sort((a: any, b: any) => {
    if (!sortBy) return 0;
    
    let aVal = a[sortBy];
    let bVal = b[sortBy];
    
    if (sortBy === 'client') {
      aVal = clients?.find((c: any) => c.id === a.clientId)?.clientName || '';
      bVal = clients?.find((c: any) => c.id === b.clientId)?.clientName || '';
    }
    
    if (sortOrder === 'asc') {
      return aVal > bVal ? 1 : -1;
    } else {
      return aVal < bVal ? 1 : -1;
    }
  });

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  // Export to Excel (simplified - just downloads as CSV)
  const handleExport = () => {
    const headers = ['Trip Code', 'Route', 'Client', 'Driver', 'Vehicle', 'Type', 'Load Date', 'Delivery Date', 'Variance', 'Status'];
    const rows = sortedTrips?.map((trip: any) => {
      const route = routes?.find((r: any) => r.id === trip.routeId);
      const client = clients?.find((c: any) => c.id === trip.clientId);
      const driver = drivers?.find((d: any) => d.id === trip.driverId);
      const vehicle = vehicles?.find((v: any) => v.id === trip.vehicleId);
      
      return [
        trip.tripCode,
        route?.routeCode || '',
        client?.clientName || '',
        driver?.fullName || '',
        vehicle?.plateNo || '',
        trip.tripType,
        trip.loadDate || '',
        trip.deliveryDate || '',
        trip.varianceDays !== null ? `${trip.varianceDays}d` : '',
        trip.status,
      ].join(',');
    });
    
    const csv = [headers.join(','), ...(rows || [])].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trips-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    toast.success("Trips exported successfully");
  };

  if (isLoading) return <div className="flex items-center justify-center h-96">Loading...</div>;

  return (
    <div className="container py-8 bg-gray-50 min-h-screen">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Trips Management</h1>
          <p className="text-gray-600 mt-1">Professional TMS Dashboard</p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={handleExport}>
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
          <Button onClick={() => setLocation("/trips/new")} className="bg-blue-600 hover:bg-blue-700">
            <Plus className="w-4 h-4 mr-2" />
            Add Trip
          </Button>
        </div>
      </div>

      {/* Search and Filter Bar */}
      <div className="bg-white p-4 rounded-lg border mb-4 space-y-3">
        <div className="flex gap-3 items-center">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="Search by Trip Code..."
              value={searchCode}
              onChange={(e) => setSearchCode(e.target.value)}
              className="pl-10"
            />
          </div>
          <Button variant="outline" onClick={() => setShowFilters(!showFilters)}>
            <Filter className="w-4 h-4 mr-2" />
            Filters
          </Button>
        </div>
        
        {showFilters && (
          <div className="grid grid-cols-4 gap-3 pt-3 border-t">
            <Select value={filterClient} onValueChange={setFilterClient}>
              <SelectTrigger>
                <SelectValue placeholder="All Clients" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Clients</SelectItem>
                {clients?.map((client: any) => (
                  <SelectItem key={client.id} value={client.id.toString()}>
                    {client.clientName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger>
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="planned">Planned</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filterDriver} onValueChange={setFilterDriver}>
              <SelectTrigger>
                <SelectValue placeholder="All Drivers" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Drivers</SelectItem>
                {drivers?.map((driver: any) => (
                  <SelectItem key={driver.id} value={driver.id.toString()}>
                    {driver.fullName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button variant="outline" onClick={() => {
              setSearchCode("");
              setFilterClient("all");
              setFilterStatus("all");
              setFilterDriver("all");
            }}>
              Clear Filters
            </Button>
          </div>
        )}
      </div>

      {/* Enhanced Table */}
      <div className="bg-white rounded-lg border shadow-sm">
        <Table>
          <TableHeader className="bg-gray-50">
            <TableRow>
              <TableHead className="cursor-pointer hover:bg-gray-100" onClick={() => handleSort('tripCode')}>
                Trip Code {sortBy === 'tripCode' && (sortOrder === 'asc' ? '↑' : '↓')}
              </TableHead>
              <TableHead>Route</TableHead>
              <TableHead className="cursor-pointer hover:bg-gray-100" onClick={() => handleSort('client')}>
                Client {sortBy === 'client' && (sortOrder === 'asc' ? '↑' : '↓')}
              </TableHead>
              <TableHead>Driver</TableHead>
              <TableHead>Vehicle</TableHead>
              <TableHead>Type</TableHead>
              <TableHead className="cursor-pointer hover:bg-gray-100" onClick={() => handleSort('loadDate')}>
                Load Date {sortBy === 'loadDate' && (sortOrder === 'asc' ? '↑' : '↓')}
              </TableHead>
              <TableHead>Delivery</TableHead>
              <TableHead className="text-center">Variance</TableHead>
              <TableHead className="text-center">Performance</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedTrips?.map((trip: any) => {
              const route = routes?.find((r: any) => r.id === trip.routeId);
              const client = clients?.find((c: any) => c.id === trip.clientId);
              const driver = drivers?.find((d: any) => d.id === trip.driverId);
              const vehicle = vehicles?.find((v: any) => v.id === trip.vehicleId);
              const performance = calculatePerformance(trip);

              return (
                <TooltipProvider key={trip.id}>
                  <TableRow className={cn("hover:bg-gray-50", getStatusColor(trip.status))}>
                    <TableCell className="font-medium">
                      <Tooltip>
                        <TooltipTrigger>{trip.tripCode}</TooltipTrigger>
                        <TooltipContent>
                          <p className="font-semibold">{trip.tripCode}</p>
                          <p className="text-xs">Click to view details</p>
                        </TooltipContent>
                      </Tooltip>
                    </TableCell>
                    <TableCell>
                      <Tooltip>
                        <TooltipTrigger>
                          {route ? (
                            <span className="text-sm">
                              {route.origin?.substring(0, 10)}{route.origin?.length > 10 ? '...' : ''} → {route.destination?.substring(0, 10)}{route.destination?.length > 10 ? '...' : ''}
                            </span>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </TooltipTrigger>
                        <TooltipContent>
                          <p className="font-semibold">{route?.origin} → {route?.destination}</p>
                          <p className="text-xs">Code: {route?.routeCode} | Distance: {route?.distanceKm}km | Duration: {route?.expectedTimeHours}h</p>
                        </TooltipContent>
                      </Tooltip>
                    </TableCell>
                    <TableCell>{client?.clientName || "-"}</TableCell>
                    <TableCell>{driver?.fullName || "-"}</TableCell>
                    <TableCell>
                      {vehicle ? (
                        <Tooltip>
                          <TooltipTrigger>
                            <span className="text-sm font-medium">{vehicle.plateNo}</span>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="font-semibold">{vehicle.plateNo} - {vehicle.model}</p>
                            <p className="text-xs">Year: {vehicle.year} | Status: {vehicle.status}</p>
                          </TooltipContent>
                        </Tooltip>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </TableCell>
                    <TableCell className="capitalize">{trip.tripType}</TableCell>
                    <TableCell>{trip.loadDate ? new Date(trip.loadDate).toLocaleDateString() : "-"}</TableCell>
                    <TableCell>{trip.deliveryDate ? new Date(trip.deliveryDate).toLocaleDateString() : "-"}</TableCell>
                    <TableCell className={cn("text-center font-semibold", getVarianceColor(trip.varianceDays))}>
                      {trip.varianceDays !== null ? (
                        trip.varianceDays === 0 ? "0d" : `${trip.varianceDays > 0 ? '+' : ''}${trip.varianceDays}d`
                      ) : "-"}
                    </TableCell>
                    <TableCell className="text-center">
                      <span className={cn("px-2 py-1 rounded-full text-xs font-semibold", getPerformanceColor(performance))}>
                        {performance}%
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className={cn("px-2 py-1 rounded-full text-xs font-medium", getStatusBadge(trip.status))}>
                        {trip.status}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1 justify-end">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button variant="ghost" size="sm" onClick={() => setViewTrip(trip)}>
                              <Eye className="w-4 h-4 text-blue-600" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>View Details</TooltipContent>
                        </Tooltip>
                        
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button variant="ghost" size="sm" onClick={() => setLocation(`/trips/edit/${trip.id}`)}>
                              <Pencil className="w-4 h-4 text-gray-600" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Edit Trip</TooltipContent>
                        </Tooltip>
                        
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button variant="ghost" size="sm" onClick={() => handleDelete(trip.id)}>
                              <Trash2 className="w-4 h-4 text-red-600" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Delete Trip</TooltipContent>
                        </Tooltip>
                      </div>
                    </TableCell>
                  </TableRow>
                </TooltipProvider>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* View Details Modal */}
      <Dialog open={!!viewTrip} onOpenChange={() => setViewTrip(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Trip Details - {viewTrip?.tripCode}</DialogTitle>
          </DialogHeader>
          {viewTrip && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Route</p>
                <p className="font-semibold">
                  {routes?.find((r: any) => r.id === viewTrip.routeId)?.routeCode} - 
                  {routes?.find((r: any) => r.id === viewTrip.routeId)?.origin} → 
                  {routes?.find((r: any) => r.id === viewTrip.routeId)?.destination}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Client</p>
                <p className="font-semibold">{clients?.find((c: any) => c.id === viewTrip.clientId)?.clientName || "-"}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Driver</p>
                <p className="font-semibold">{drivers?.find((d: any) => d.id === viewTrip.driverId)?.fullName || "-"}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Vehicle</p>
                <p className="font-semibold">{vehicles?.find((v: any) => v.id === viewTrip.vehicleId)?.plateNo || "-"}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Trip Duration</p>
                <p className="font-semibold">{viewTrip.tripDuration ? `${viewTrip.tripDuration} days` : "-"}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Variance</p>
                <p className={cn("font-semibold", getVarianceColor(viewTrip.varianceDays))}>
                  {viewTrip.varianceDays !== null ? `${viewTrip.varianceDays > 0 ? '+' : ''}${viewTrip.varianceDays} days` : "-"}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Planned Quantity</p>
                <p className="font-semibold">{viewTrip.plannedQuantity || "-"}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Delivered Quantity</p>
                <p className="font-semibold">{viewTrip.deliveredQuantity || "-"}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Quantity Difference</p>
                <p className={cn("font-semibold", viewTrip.quantityDifference < 0 ? "text-red-600" : "text-green-600")}>
                  {viewTrip.quantityDifference !== null ? viewTrip.quantityDifference : "-"}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Performance Score</p>
                <p className={cn("font-semibold", getPerformanceColor(calculatePerformance(viewTrip)))}>
                  {calculatePerformance(viewTrip)}%
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-sm text-gray-600">Notes</p>
                <p className="font-semibold">{viewTrip.notes || "No notes"}</p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

