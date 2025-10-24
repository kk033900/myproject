import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Truck, Users, FileText, Wrench, Container, MapPin, AlertCircle, Clock, TrendingUp, TrendingDown, Activity, Plus, ChevronRight } from "lucide-react";
import { useLocation } from "wouter";
import { useState, useMemo } from "react";
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, BarChart, Bar } from 'recharts';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export default function Dashboard() {
  const [, setLocation] = useLocation();
  const [dateRange, setDateRange] = useState<"today" | "week" | "month">("month");
  
  const { data: allVehicles } = trpc.vehicles.list.useQuery();
  const { data: allDrivers } = trpc.drivers.list.useQuery();
  const { data: allTrips } = trpc.trips.list.useQuery();
  const { data: trailers } = trpc.trailers.list.useQuery();
  const { data: clients } = trpc.clients.list.useQuery();
  const { data: maintenances } = trpc.maintenances.list.useQuery();
  const { data: fuel } = trpc.fuels.list.useQuery();

  // Filter data based on date range
  const { trips, vehicles, drivers } = useMemo(() => {
    const now = new Date();
    let startDate: Date;

    if (dateRange === "today") {
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    } else if (dateRange === "week") {
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    }

    const filteredTrips = allTrips?.filter((t) => {
      const tripDate = new Date(t.loadDate);
      return tripDate >= startDate;
    }) || [];

    return {
      trips: filteredTrips,
      vehicles: allVehicles || [],
      drivers: allDrivers || []
    };
  }, [allTrips, allVehicles, allDrivers, dateRange]);

  // Calculate previous period data for trends
  const previousPeriodData = useMemo(() => {
    const now = new Date();
    let currentStart: Date, previousStart: Date, previousEnd: Date;

    if (dateRange === "today") {
      currentStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      previousStart = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      previousEnd = currentStart;
    } else if (dateRange === "week") {
      currentStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      previousStart = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
      previousEnd = currentStart;
    } else {
      currentStart = new Date(now.getFullYear(), now.getMonth(), 1);
      previousStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      previousEnd = currentStart;
    }

    const previousTrips = allTrips?.filter((t) => {
      const tripDate = new Date(t.loadDate);
      return tripDate >= previousStart && tripDate < previousEnd;
    }) || [];

    return {
      tripsInProgress: previousTrips.filter((t) => t.status === "in_progress").length,
      delayedTrips: previousTrips.filter((t) => t.varianceDays && t.varianceDays > 0).length,
    };
  }, [allTrips, dateRange]);

  // Helper function to calculate trend
  const calculateTrend = (current: number, previous: number) => {
    if (previous === 0) return { change: "N/A", trending: "neutral" as const };
    const diff = current - previous;
    const percentage = ((diff / previous) * 100).toFixed(1);
    return {
      change: `${diff > 0 ? '+' : ''}${percentage}%`,
      trending: (diff > 0 ? "up" : diff < 0 ? "down" : "neutral") as "up" | "down" | "neutral"
    };
  };

  // Calculate operational KPIs
  const tripsInProgress = trips?.filter((t) => t.status === "in_progress").length || 0;
  const delayedTrips = trips?.filter((t) => t.varianceDays && t.varianceDays > 0).length || 0;
  const totalTrips = trips?.length || 0;
  const completedTrips = trips?.filter((t) => t.status === "completed").length || 0;
  const onTimeTrips = trips?.filter((t) => t.status === "completed" && (!t.varianceDays || t.varianceDays <= 0)).length || 0;
  const onTimePercentage = completedTrips > 0 ? Math.round((onTimeTrips / completedTrips) * 100) : 0;
  
  // Calculate average variance
  const avgVariance = useMemo(() => {
    const completedWithVariance = trips?.filter((t) => t.status === "completed" && t.varianceDays !== null) || [];
    if (completedWithVariance.length === 0) return 0;
    const sum = completedWithVariance.reduce((acc, t) => acc + (t.varianceDays || 0), 0);
    return Math.round((sum / completedWithVariance.length) * 10) / 10;
  }, [trips]);

  // Calculate fuel efficiency (km/l)
  const fuelEfficiency = useMemo(() => {
    if (!fuel || fuel.length === 0 || !trips || trips.length === 0) return null;
    
    const tripsWithDistance = trips.filter((t: any) => t.actualDistance && t.actualDistance > 0);
    if (tripsWithDistance.length === 0) return null;
    
    const totalDistance = tripsWithDistance.reduce((acc: number, t: any) => acc + parseInt(t.actualDistance || 0), 0);
    const totalLiters = fuel.reduce((acc: number, f: any) => acc + (f.quantityLiters || 0), 0);
    
    if (totalLiters > 0 && totalDistance > 0) {
      return Math.round((totalDistance / totalLiters) * 10) / 10;
    }
    return null;
  }, [fuel, trips]);

  // Calculate average delivered quantity
  const avgDeliveredQty = useMemo(() => {
    const tripsWithQty = trips?.filter((t) => t.deliveredQuantity) || [];
    if (tripsWithQty.length === 0) return 0;
    const sum = tripsWithQty.reduce((acc, t) => acc + (t.deliveredQuantity || 0), 0);
    return Math.round((sum / tripsWithQty.length) * 10) / 10;
  }, [trips]);

  // Alerts
  const vehiclesDueForMaintenance = vehicles?.filter((v) => v.status === "maintenance").length || 0;
  const pendingPODs = trips?.filter((t) => t.podReceived === "pending").length || 0;

  // Vehicle status breakdown
  const vehiclesAvailable = vehicles?.filter((v) => v.status === "available").length || 0;
  const vehiclesInTrip = vehicles?.filter((v) => v.status === "in_use").length || 0;
  const vehiclesInMaintenance = vehicles?.filter((v) => v.status === "maintenance").length || 0;

  // Trips per client (for pie chart data)
  const tripsPerClient = useMemo(() => {
    const clientMap = new Map<string, number>();
    trips?.forEach((trip) => {
      const clientName = clients?.find((c) => c.id === trip.clientId)?.clientName || "Unknown";
      clientMap.set(clientName, (clientMap.get(clientName) || 0) + 1);
    });
    return Array.from(clientMap.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [trips, clients]);

  // Trips per day (last 7 days)
  const tripsPerDay = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dayTrips = allTrips?.filter((t) => {
        const tripDate = new Date(t.loadDate);
        return tripDate.toDateString() === date.toDateString();
      }).length || 0;
      days.push({ date: date.toLocaleDateString('en-US', { weekday: 'short' }), count: dayTrips });
    }
    return days;
  }, [allTrips]);

  // Vehicle status data for chart
  const vehicleStatusData = [
    { name: 'Available', value: vehiclesAvailable, color: '#10b981' },
    { name: 'In Trip', value: vehiclesInTrip, color: '#f59e0b' },
    { name: 'Maintenance', value: vehiclesInMaintenance, color: '#ef4444' }
  ].filter(item => item.value > 0);

  const stats = [
    {
      title: "Total Vehicles",
      value: vehicles?.length || 0,
      icon: Truck,
      gradient: "from-blue-500 to-blue-600",
      trend: calculateTrend(vehicles?.length || 0, allVehicles?.length || 0),
      link: "/vehicles"
    },
    {
      title: "Active Drivers",
      value: drivers?.filter((d) => d.status === "available").length || 0,
      icon: Users,
      gradient: "from-green-500 to-green-600",
      trend: calculateTrend(
        drivers?.filter((d) => d.status === "available").length || 0,
        allDrivers?.filter((d) => d.status === "available").length || 0
      ),
      link: "/drivers"
    },
    {
      title: "Trips in Progress",
      value: tripsInProgress,
      icon: Activity,
      gradient: "from-orange-500 to-orange-600",
      trend: calculateTrend(tripsInProgress, previousPeriodData.tripsInProgress),
      link: "/trips"
    },
    {
      title: "Total Trailers",
      value: trailers?.length || 0,
      icon: Container,
      gradient: "from-purple-500 to-purple-600",
      trend: { change: "0%", trending: "neutral" as const },
      link: "/trailers"
    },
    {
      title: "Active Clients",
      value: clients?.filter((c) => c.status === "active").length || 0,
      icon: MapPin,
      gradient: "from-pink-500 to-pink-600",
      trend: calculateTrend(
        clients?.filter((c) => c.status === "active").length || 0,
        clients?.filter((c) => c.status === "active").length || 0
      ),
      link: "/clients"
    },
    {
      title: "Delayed Trips",
      value: delayedTrips,
      icon: Clock,
      gradient: "from-red-500 to-red-600",
      trend: calculateTrend(delayedTrips, previousPeriodData.delayedTrips),
      link: "/trips"
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header with Date Range Selector and Quick Actions */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-900">Dashboard</h1>
          <p className="text-slate-600 mt-2">Fleet Management System Overview</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-600 font-medium">Period:</span>
            <Select value={dateRange} onValueChange={(v: any) => setDateRange(v)}>
              <SelectTrigger className="w-[150px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="week">This Week</SelectItem>
                <SelectItem value="month">This Month</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={() => setLocation('/trips/new')} className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            New Trip
          </Button>
        </div>
      </div>

      {/* Active Alerts - Now Interactive */}
      {(vehiclesDueForMaintenance > 0 || delayedTrips > 0 || pendingPODs > 0) && (
        <Card className="border-orange-200 bg-orange-50 shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-orange-900">
              <AlertCircle className="h-5 w-5" />
              Active Alerts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {vehiclesDueForMaintenance > 0 && (
                <div 
                  className="flex items-center justify-between p-3 bg-white rounded-lg border border-red-200 hover:border-red-400 hover:shadow-md transition-all cursor-pointer group"
                  onClick={() => setLocation('/maintenance')}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">🚨</span>
                    <div>
                      <div className="font-semibold text-red-900">{vehiclesDueForMaintenance} Vehicles Due for Maintenance</div>
                      <div className="text-xs text-red-700">Immediate attention required</div>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-red-400 group-hover:text-red-600 group-hover:translate-x-1 transition-all" />
                </div>
              )}
              {delayedTrips > 0 && (
                <div 
                  className="flex items-center justify-between p-3 bg-white rounded-lg border border-orange-200 hover:border-orange-400 hover:shadow-md transition-all cursor-pointer group"
                  onClick={() => setLocation('/trips')}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">⚠️</span>
                    <div>
                      <div className="font-semibold text-orange-900">{delayedTrips} Trips Delayed</div>
                      <div className="text-xs text-orange-700">Beyond expected delivery time</div>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-orange-400 group-hover:text-orange-600 group-hover:translate-x-1 transition-all" />
                </div>
              )}
              {pendingPODs > 0 && (
                <div 
                  className="flex items-center justify-between p-3 bg-white rounded-lg border border-yellow-200 hover:border-yellow-400 hover:shadow-md transition-all cursor-pointer group"
                  onClick={() => setLocation('/trips')}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">📄</span>
                    <div>
                      <div className="font-semibold text-yellow-900">{pendingPODs} POD Documents Pending</div>
                      <div className="text-xs text-yellow-700">Awaiting proof of delivery</div>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-yellow-400 group-hover:text-yellow-600 group-hover:translate-x-1 transition-all" />
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stats Cards with Gradient - Now Clickable */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card 
              key={stat.title} 
              className="overflow-hidden cursor-pointer hover:shadow-xl transition-all duration-200 transform hover:-translate-y-1"
              onClick={() => setLocation(stat.link)}
            >
              <div className={`h-2 bg-gradient-to-r ${stat.gradient}`}></div>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-slate-600">
                  {stat.title}
                </CardTitle>
                <div className={`p-3 rounded-lg bg-gradient-to-br ${stat.gradient}`}>
                  <Icon className="h-7 w-7 text-white" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-end justify-between">
                  <div className="text-3xl font-bold">{stat.value}</div>
                  <div className="flex items-center gap-2">
                    <div className={`flex items-center gap-1 text-sm font-medium ${
                      stat.trend.trending === "up" ? "text-green-600" : 
                      stat.trend.trending === "down" ? "text-red-600" : "text-gray-600"
                    }`}>
                      {stat.trend.trending === "up" && <TrendingUp className="h-4 w-4" />}
                      {stat.trend.trending === "down" && <TrendingDown className="h-4 w-4" />}
                      <span>{stat.trend.change}</span>
                    </div>
                    <ChevronRight className="h-4 w-4 text-gray-400" />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Operational KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200 shadow-md">
          <CardContent className="pt-6">
            <div className="text-sm text-blue-700 font-medium">Fuel Efficiency</div>
            <div className="text-2xl font-bold text-blue-900 mt-1">
              ⛽ {fuelEfficiency !== null ? `${fuelEfficiency} km/l` : 'N/A'}
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200 shadow-md">
          <CardContent className="pt-6">
            <div className="text-sm text-green-700 font-medium">Avg Delivered Qty</div>
            <div className="text-2xl font-bold text-green-900 mt-1">
              📦 {avgDeliveredQty} tons
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200 shadow-md">
          <CardContent className="pt-6">
            <div className="text-sm text-purple-700 font-medium">On-Time Delivery</div>
            <div className="text-2xl font-bold text-purple-900 mt-1">
              ⏰ {onTimePercentage}%
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-yellow-50 to-yellow-100 border-yellow-200 shadow-md">
          <CardContent className="pt-6">
            <div className="text-sm text-yellow-700 font-medium">Avg Variance</div>
            <div className="text-2xl font-bold text-yellow-900 mt-1">
              ⚖️ {avgVariance} days
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Trips per Client - Pie Chart */}
        <Card className="shadow-md">
          <CardHeader>
            <CardTitle>Trips per Client (Top 5)</CardTitle>
          </CardHeader>
          <CardContent>
            {tripsPerClient.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={tripsPerClient}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {tripsPerClient.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-gray-500">
                No trip data available
              </div>
            )}
          </CardContent>
        </Card>

        {/* Vehicle Status - Donut Chart */}
        <Card className="shadow-md">
          <CardHeader>
            <CardTitle>Vehicle Status</CardTitle>
          </CardHeader>
          <CardContent>
            {vehicleStatusData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={vehicleStatusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    fill="#8884d8"
                    paddingAngle={5}
                    dataKey="value"
                    label={({ name, value }) => `${name}: ${value}`}
                  >
                    {vehicleStatusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-gray-500">
                No vehicle data available
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Trips per Day - Line Chart */}
      <Card className="shadow-md">
        <CardHeader>
          <CardTitle>Trips per Day (Last 7 Days)</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={tripsPerDay}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Line 
                type="monotone" 
                dataKey="count" 
                stroke="#3b82f6" 
                strokeWidth={3}
                dot={{ fill: '#3b82f6', r: 5 }}
                activeDot={{ r: 8 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Recent Trips */}
      <Card className="shadow-md">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent Trips</CardTitle>
          <Button variant="outline" size="sm" onClick={() => setLocation('/trips')}>
            View All Trips
          </Button>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {trips?.slice(0, 5).map((trip) => {
              const client = clients?.find((c) => c.id === trip.clientId);
              const driver = drivers?.find((d) => d.id === trip.driverId);
              
              return (
                <div key={trip.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer" onClick={() => setLocation('/trips')}>
                  <div className="flex-1">
                    <div className="font-semibold text-slate-900">{trip.tripCode}</div>
                    <div className="text-sm text-slate-600">
                      {trip.origin} → {trip.destination}
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-sm">
                      <div className="text-slate-600">Driver</div>
                      <div className="font-medium">{driver?.driverName || 'N/A'}</div>
                    </div>
                    <div className="text-sm">
                      <div className="text-slate-600">Client</div>
                      <div className="font-medium">{client?.clientName || 'N/A'}</div>
                    </div>
                    <div>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        trip.status === 'completed' ? 'bg-green-100 text-green-700' :
                        trip.status === 'in_progress' ? 'bg-blue-100 text-blue-700' :
                        'bg-yellow-100 text-yellow-700'
                      }`}>
                        {trip.status}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
            {(!trips || trips.length === 0) && (
              <div className="text-center py-8 text-gray-500">
                No trips found for the selected period
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* System Insight */}
      {onTimePercentage === 100 && completedTrips > 0 && (
        <Card className="bg-gradient-to-r from-green-50 to-emerald-50 border-green-200 shadow-md">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="text-4xl">💡</div>
              <div>
                <div className="font-semibold text-green-900">System Insight</div>
                <div className="text-green-800">
                  Excellent performance! 100% of trips completed on time this {dateRange}.
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

