import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileText, Download, TrendingUp, Truck, Users, DollarSign, BarChart3, PieChart, Calendar } from "lucide-react";
import { useState, useMemo } from "react";

export default function Reports() {
  const [dateRange, setDateRange] = useState<"week" | "month" | "quarter" | "year">("month");
  const [selectedClient, setSelectedClient] = useState<string>("all");
  const [selectedReport, setSelectedReport] = useState<string>("overview");

  const { data: trips } = trpc.trips.list.useQuery();
  const { data: vehicles } = trpc.vehicles.list.useQuery();
  const { data: drivers } = trpc.drivers.list.useQuery();
  const { data: clients } = trpc.clients.list.useQuery();
  const { data: fuel } = trpc.fuels.list.useQuery();
  const { data: maintenances } = trpc.maintenances.list.useQuery();

  // Filter trips by date range
  const filteredTrips = useMemo(() => {
    if (!trips) return [];
    const now = new Date();
    const cutoffDate = new Date();
    
    switch (dateRange) {
      case "week":
        cutoffDate.setDate(now.getDate() - 7);
        break;
      case "month":
        cutoffDate.setMonth(now.getMonth() - 1);
        break;
      case "quarter":
        cutoffDate.setMonth(now.getMonth() - 3);
        break;
      case "year":
        cutoffDate.setFullYear(now.getFullYear() - 1);
        break;
    }

    return trips.filter((trip) => {
      const tripDate = new Date(trip.loadDate);
      const matchesDate = tripDate >= cutoffDate;
      const matchesClient = selectedClient === "all" || trip.clientId === parseInt(selectedClient);
      return matchesDate && matchesClient;
    });
  }, [trips, dateRange, selectedClient]);

  // Calculate Trips Report Metrics
  const tripsMetrics = useMemo(() => {
    const total = filteredTrips.length;
    const completed = filteredTrips.filter((t) => t.status === "completed").length;
    const planned = filteredTrips.filter((t) => t.status === "planned").length;
    const inProgress = filteredTrips.filter((t) => t.status === "in_progress").length;
    const cancelled = filteredTrips.filter((t) => t.status === "cancelled").length;
    const delayed = filteredTrips.filter((t) => t.varianceDays && t.varianceDays > 0).length;
    const onTime = filteredTrips.filter((t) => t.status === "completed" && (!t.varianceDays || t.varianceDays <= 0)).length;
    const onTimeRate = completed > 0 ? Math.round((onTime / completed) * 100) : 0;
    
    const avgDuration = filteredTrips.filter((t) => t.tripDuration).length > 0
      ? Math.round(
          filteredTrips.reduce((acc, t) => acc + (t.tripDuration || 0), 0) /
          filteredTrips.filter((t) => t.tripDuration).length * 10
        ) / 10
      : 0;

    const avgVariance = filteredTrips.filter((t) => t.varianceDays !== null).length > 0
      ? Math.round(
          filteredTrips.reduce((acc, t) => acc + (t.varianceDays || 0), 0) /
          filteredTrips.filter((t) => t.varianceDays !== null).length * 10
        ) / 10
      : 0;

    return { total, completed, planned, inProgress, cancelled, delayed, onTime, onTimeRate, avgDuration, avgVariance };
  }, [filteredTrips]);

  // Calculate Fleet Performance Metrics
  const fleetMetrics = useMemo(() => {
    const totalVehicles = vehicles?.length || 0;
    const available = vehicles?.filter((v) => v.status === "available").length || 0;
    const inUse = vehicles?.filter((v) => v.status === "in_use").length || 0;
    const maintenance = vehicles?.filter((v) => v.status === "maintenance").length || 0;
    const utilizationRate = totalVehicles > 0 ? Math.round((inUse / totalVehicles) * 100) : 0;

    const totalFuelCost = fuel?.reduce((acc: number, f: any) => acc + (f.totalCost || 0), 0) || 0;
    const totalMaintenanceCost = maintenances?.reduce((acc: number, m: any) => acc + (m.cost || 0), 0) || 0;
    const avgFuelCostPerVehicle = totalVehicles > 0 ? Math.round(totalFuelCost / totalVehicles) : 0;
    const avgMaintenanceCostPerVehicle = totalVehicles > 0 ? Math.round(totalMaintenanceCost / totalVehicles) : 0;

    return {
      totalVehicles,
      available,
      inUse,
      maintenance,
      utilizationRate,
      totalFuelCost,
      totalMaintenanceCost,
      avgFuelCostPerVehicle,
      avgMaintenanceCostPerVehicle,
    };
  }, [vehicles, fuel, maintenances]);

  // Calculate Driver Performance Metrics
  const driverMetrics = useMemo(() => {
    const driverStats = drivers?.map((driver) => {
      const driverTrips = filteredTrips.filter((t) => t.driverId === driver.id);
      const completedTrips = driverTrips.filter((t) => t.status === "completed").length;
      const onTimeTrips = driverTrips.filter((t) => t.status === "completed" && (!t.varianceDays || t.varianceDays <= 0)).length;
      const onTimeRate = completedTrips > 0 ? Math.round((onTimeTrips / completedTrips) * 100) : 0;
      
      return {
        id: driver.id,
        name: driver.fullName,
        totalTrips: driverTrips.length,
        completedTrips,
        onTimeRate,
        performanceScore: driver.performanceScore || 0,
      };
    }) || [];

    return driverStats.sort((a, b) => b.performanceScore - a.performanceScore).slice(0, 10);
  }, [drivers, filteredTrips]);

  // Calculate Financial Metrics
  const financialMetrics = useMemo(() => {
    // Calculate estimated revenue based on trips (placeholder calculation)
    const totalRevenue = filteredTrips.length * 1000; // Estimated 1000 SAR per trip
    const totalFuelCost = fuel?.reduce((acc: number, f: any) => acc + (f.totalCost || 0), 0) || 0;
    const totalMaintenanceCost = maintenances?.reduce((acc: number, m: any) => acc + (m.cost || 0), 0) || 0;
    const totalCosts = totalFuelCost + totalMaintenanceCost;
    const profit = totalRevenue - totalCosts;
    const profitMargin = totalRevenue > 0 ? Math.round((profit / totalRevenue) * 100) : 0;
    const avgRevenuePerTrip = filteredTrips.length > 0 ? Math.round(totalRevenue / filteredTrips.length) : 0;
    const avgCostPerTrip = filteredTrips.length > 0 ? Math.round(totalCosts / filteredTrips.length) : 0;

    return {
      totalRevenue,
      totalFuelCost,
      totalMaintenanceCost,
      totalCosts,
      profit,
      profitMargin,
      avgRevenuePerTrip,
      avgCostPerTrip,
    };
  }, [filteredTrips, fuel, maintenances]);

  // Client Analysis
  const clientAnalysis = useMemo(() => {
    return clients?.map((client) => {
      const clientTrips = filteredTrips.filter((t) => t.clientId === client.id);
      const revenue = clientTrips.length * 1000; // Estimated 1000 SAR per trip
      return {
        id: client.id,
        name: client.clientName,
        trips: clientTrips.length,
        revenue,
      };
    }).sort((a, b) => b.revenue - a.revenue).slice(0, 5) || [];
  }, [clients, filteredTrips]);

  const handleExportPDF = (reportType: string) => {
    alert(`Exporting ${reportType} report to PDF... (Feature coming soon)`);
  };

  const handleExportExcel = (reportType: string) => {
    alert(`Exporting ${reportType} report to Excel... (Feature coming soon)`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-slate-900">📊 Reports & Analytics</h1>
        <p className="text-slate-600 mt-2">Generate comprehensive fleet management reports</p>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap gap-4">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-slate-600" />
              <span className="text-sm font-medium text-slate-700">Period:</span>
              <Select value={dateRange} onValueChange={(v: any) => setDateRange(v)}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="week">Last Week</SelectItem>
                  <SelectItem value="month">Last Month</SelectItem>
                  <SelectItem value="quarter">Last Quarter</SelectItem>
                  <SelectItem value="year">Last Year</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-slate-700">Client:</span>
              <Select value={selectedClient} onValueChange={setSelectedClient}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Clients</SelectItem>
                  {clients?.map((client) => (
                    <SelectItem key={client.id} value={client.id.toString()}>
                      {client.clientName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-slate-700">Report Type:</span>
              <Select value={selectedReport} onValueChange={setSelectedReport}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="overview">Overview</SelectItem>
                  <SelectItem value="trips">Trips Report</SelectItem>
                  <SelectItem value="fleet">Fleet Performance</SelectItem>
                  <SelectItem value="drivers">Driver Performance</SelectItem>
                  <SelectItem value="financial">Financial Summary</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quick Report Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => setSelectedReport("trips")}>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 mb-1">📈 Trips Report</p>
                <p className="text-2xl font-bold">{tripsMetrics.total}</p>
                <p className="text-xs text-slate-500 mt-1">{tripsMetrics.onTimeRate}% On-Time</p>
              </div>
              <FileText className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => setSelectedReport("fleet")}>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 mb-1">🚛 Fleet Performance</p>
                <p className="text-2xl font-bold">{fleetMetrics.utilizationRate}%</p>
                <p className="text-xs text-slate-500 mt-1">Utilization Rate</p>
              </div>
              <Truck className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => setSelectedReport("drivers")}>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 mb-1">👨‍✈️ Driver Performance</p>
                <p className="text-2xl font-bold">{driverMetrics.length}</p>
                <p className="text-xs text-slate-500 mt-1">Active Drivers</p>
              </div>
              <Users className="h-8 w-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => setSelectedReport("financial")}>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600 mb-1">💰 Financial Summary</p>
                <p className="text-2xl font-bold">{financialMetrics.profitMargin}%</p>
                <p className="text-xs text-slate-500 mt-1">Profit Margin</p>
              </div>
              <DollarSign className="h-8 w-8 text-amber-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Reports */}
      {selectedReport === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Overview Summary */}
          <Card>
            <CardHeader>
              <CardTitle>Summary Overview</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between items-center p-3 bg-blue-50 rounded">
                  <span className="text-sm font-medium">Total Trips</span>
                  <span className="text-lg font-bold text-blue-700">{tripsMetrics.total}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-green-50 rounded">
                  <span className="text-sm font-medium">Completed Trips</span>
                  <span className="text-lg font-bold text-green-700">{tripsMetrics.completed}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-orange-50 rounded">
                  <span className="text-sm font-medium">In Progress</span>
                  <span className="text-lg font-bold text-orange-700">{tripsMetrics.inProgress}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-purple-50 rounded">
                  <span className="text-sm font-medium">Fleet Utilization</span>
                  <span className="text-lg font-bold text-purple-700">{fleetMetrics.utilizationRate}%</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Top Clients */}
          <Card>
            <CardHeader>
              <CardTitle>Top 5 Clients by Revenue</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {clientAnalysis.map((client, idx) => (
                  <div key={client.id} className="flex items-center justify-between p-3 bg-slate-50 rounded">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold">
                        {idx + 1}
                      </div>
                      <div>
                        <p className="font-medium">{client.name}</p>
                        <p className="text-xs text-slate-500">{client.trips} trips</p>
                      </div>
                    </div>
                    <span className="font-bold text-green-600">{client.revenue} SAR</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {selectedReport === "trips" && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>📈 Trips Performance Report</CardTitle>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => handleExportPDF("Trips")}>
                <Download className="h-4 w-4 mr-2" />
                PDF
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleExportExcel("Trips")}>
                <Download className="h-4 w-4 mr-2" />
                Excel
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="p-4 bg-blue-50 rounded-lg">
                <p className="text-sm text-blue-700 mb-1">Total Trips</p>
                <p className="text-3xl font-bold text-blue-900">{tripsMetrics.total}</p>
              </div>
              <div className="p-4 bg-green-50 rounded-lg">
                <p className="text-sm text-green-700 mb-1">On-Time Rate</p>
                <p className="text-3xl font-bold text-green-900">{tripsMetrics.onTimeRate}%</p>
              </div>
              <div className="p-4 bg-orange-50 rounded-lg">
                <p className="text-sm text-orange-700 mb-1">Delayed Trips</p>
                <p className="text-3xl font-bold text-orange-900">{tripsMetrics.delayed}</p>
              </div>
              <div className="p-4 bg-purple-50 rounded-lg">
                <p className="text-sm text-purple-700 mb-1">Avg Duration</p>
                <p className="text-3xl font-bold text-purple-900">{tripsMetrics.avgDuration}d</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">Status Distribution</h4>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="w-full bg-slate-200 rounded-full h-3">
                      <div className="bg-green-500 h-3 rounded-full" style={{ width: `${tripsMetrics.total > 0 ? (tripsMetrics.completed / tripsMetrics.total) * 100 : 0}%` }}></div>
                    </div>
                    <span className="text-sm whitespace-nowrap">Completed: {tripsMetrics.completed}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-full bg-slate-200 rounded-full h-3">
                      <div className="bg-blue-500 h-3 rounded-full" style={{ width: `${tripsMetrics.total > 0 ? (tripsMetrics.inProgress / tripsMetrics.total) * 100 : 0}%` }}></div>
                    </div>
                    <span className="text-sm whitespace-nowrap">In Progress: {tripsMetrics.inProgress}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-full bg-slate-200 rounded-full h-3">
                      <div className="bg-yellow-500 h-3 rounded-full" style={{ width: `${tripsMetrics.total > 0 ? (tripsMetrics.planned / tripsMetrics.total) * 100 : 0}%` }}></div>
                    </div>
                    <span className="text-sm whitespace-nowrap">Planned: {tripsMetrics.planned}</span>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                <p className="text-sm font-medium text-amber-900">Average Variance: <span className="text-lg font-bold">{tripsMetrics.avgVariance} days</span></p>
                <p className="text-xs text-amber-700 mt-1">
                  {tripsMetrics.avgVariance > 0 ? "⚠️ Trips are averaging delays" : "✅ Trips are on schedule"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {selectedReport === "fleet" && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>🚛 Fleet Performance Report</CardTitle>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => handleExportPDF("Fleet")}>
                <Download className="h-4 w-4 mr-2" />
                PDF
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleExportExcel("Fleet")}>
                <Download className="h-4 w-4 mr-2" />
                Excel
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="p-4 bg-blue-50 rounded-lg">
                <p className="text-sm text-blue-700 mb-1">Total Vehicles</p>
                <p className="text-3xl font-bold text-blue-900">{fleetMetrics.totalVehicles}</p>
              </div>
              <div className="p-4 bg-green-50 rounded-lg">
                <p className="text-sm text-green-700 mb-1">Available</p>
                <p className="text-3xl font-bold text-green-900">{fleetMetrics.available}</p>
              </div>
              <div className="p-4 bg-yellow-50 rounded-lg">
                <p className="text-sm text-yellow-700 mb-1">In Use</p>
                <p className="text-3xl font-bold text-yellow-900">{fleetMetrics.inUse}</p>
              </div>
              <div className="p-4 bg-red-50 rounded-lg">
                <p className="text-sm text-red-700 mb-1">Maintenance</p>
                <p className="text-3xl font-bold text-red-900">{fleetMetrics.maintenance}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-semibold mb-3">Utilization Rate</h4>
                <div className="relative pt-1">
                  <div className="flex mb-2 items-center justify-between">
                    <div>
                      <span className="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-blue-600 bg-blue-200">
                        {fleetMetrics.utilizationRate}%
                      </span>
                    </div>
                  </div>
                  <div className="overflow-hidden h-4 mb-4 text-xs flex rounded bg-blue-200">
                    <div style={{ width: `${fleetMetrics.utilizationRate}%` }} className="shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center bg-blue-500"></div>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-3">Cost Analysis</h4>
                <div className="space-y-2">
                  <div className="flex justify-between p-2 bg-slate-50 rounded">
                    <span className="text-sm">Avg Fuel Cost/Vehicle</span>
                    <span className="font-bold">{fleetMetrics.avgFuelCostPerVehicle} SAR</span>
                  </div>
                  <div className="flex justify-between p-2 bg-slate-50 rounded">
                    <span className="text-sm">Avg Maintenance Cost/Vehicle</span>
                    <span className="font-bold">{fleetMetrics.avgMaintenanceCostPerVehicle} SAR</span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {selectedReport === "drivers" && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>👨‍✈️ Driver Performance Report</CardTitle>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => handleExportPDF("Drivers")}>
                <Download className="h-4 w-4 mr-2" />
                PDF
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleExportExcel("Drivers")}>
                <Download className="h-4 w-4 mr-2" />
                Excel
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {driverMetrics.map((driver, idx) => (
                <div key={driver.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold ${
                      idx === 0 ? "bg-gradient-to-br from-yellow-400 to-yellow-600" :
                      idx === 1 ? "bg-gradient-to-br from-gray-300 to-gray-500" :
                      idx === 2 ? "bg-gradient-to-br from-orange-400 to-orange-600" :
                      "bg-gradient-to-br from-blue-400 to-blue-600"
                    }`}>
                      {idx + 1}
                    </div>
                    <div>
                      <p className="font-medium">{driver.name}</p>
                      <p className="text-sm text-slate-600">{driver.totalTrips} trips | {driver.completedTrips} completed</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-green-600">{driver.onTimeRate}%</p>
                    <p className="text-xs text-slate-500">On-Time Rate</p>
                  </div>
                </div>
              ))}
              {driverMetrics.length === 0 && (
                <p className="text-center text-slate-500 py-8">No driver data available</p>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {selectedReport === "financial" && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>💰 Financial Summary Report</CardTitle>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => handleExportPDF("Financial")}>
                <Download className="h-4 w-4 mr-2" />
                PDF
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleExportExcel("Financial")}>
                <Download className="h-4 w-4 mr-2" />
                Excel
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="p-4 bg-green-50 rounded-lg">
                <p className="text-sm text-green-700 mb-1">Total Revenue</p>
                <p className="text-2xl font-bold text-green-900">{financialMetrics.totalRevenue} SAR</p>
              </div>
              <div className="p-4 bg-red-50 rounded-lg">
                <p className="text-sm text-red-700 mb-1">Total Costs</p>
                <p className="text-2xl font-bold text-red-900">{financialMetrics.totalCosts} SAR</p>
              </div>
              <div className="p-4 bg-blue-50 rounded-lg">
                <p className="text-sm text-blue-700 mb-1">Net Profit</p>
                <p className="text-2xl font-bold text-blue-900">{financialMetrics.profit} SAR</p>
              </div>
              <div className="p-4 bg-purple-50 rounded-lg">
                <p className="text-sm text-purple-700 mb-1">Profit Margin</p>
                <p className="text-2xl font-bold text-purple-900">{financialMetrics.profitMargin}%</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-semibold mb-3">Cost Breakdown</h4>
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-sm">Fuel Costs</span>
                      <span className="text-sm font-bold">{financialMetrics.totalFuelCost} SAR</span>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-3">
                      <div className="bg-orange-500 h-3 rounded-full" style={{ width: `${financialMetrics.totalCosts > 0 ? (financialMetrics.totalFuelCost / financialMetrics.totalCosts) * 100 : 0}%` }}></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-sm">Maintenance Costs</span>
                      <span className="text-sm font-bold">{financialMetrics.totalMaintenanceCost} SAR</span>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-3">
                      <div className="bg-red-500 h-3 rounded-full" style={{ width: `${financialMetrics.totalCosts > 0 ? (financialMetrics.totalMaintenanceCost / financialMetrics.totalCosts) * 100 : 0}%` }}></div>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-3">Per Trip Metrics</h4>
                <div className="space-y-2">
                  <div className="flex justify-between p-3 bg-green-50 rounded">
                    <span className="text-sm">Avg Revenue/Trip</span>
                    <span className="font-bold text-green-700">{financialMetrics.avgRevenuePerTrip} SAR</span>
                  </div>
                  <div className="flex justify-between p-3 bg-red-50 rounded">
                    <span className="text-sm">Avg Cost/Trip</span>
                    <span className="font-bold text-red-700">{financialMetrics.avgCostPerTrip} SAR</span>
                  </div>
                  <div className="flex justify-between p-3 bg-blue-50 rounded">
                    <span className="text-sm">Avg Profit/Trip</span>
                    <span className="font-bold text-blue-700">{financialMetrics.avgRevenuePerTrip - financialMetrics.avgCostPerTrip} SAR</span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

