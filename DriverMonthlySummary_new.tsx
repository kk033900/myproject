import { useState, useMemo, useRef } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Download, FileText, FileSpreadsheet, User, TrendingUp, Clock, MapPin, DollarSign, Award, Calendar } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import html2pdf from "html2pdf.js";
import * as XLSX from "xlsx";

export default function DriverMonthlySummary() {
  const currentMonth = new Date().getMonth() + 1;
  const currentYear = new Date().getFullYear();
  
  const [selectedDriver, setSelectedDriver] = useState<string>("");
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonth.toString());
  const [selectedYear, setSelectedYear] = useState<string>(currentYear.toString());
  
  const reportRef = useRef<HTMLDivElement>(null);

  const { data: drivers } = trpc.drivers.list.useQuery();
  const { data: trips } = trpc.trips.list.useQuery();
  const { data: routes } = trpc.routes.list.useQuery();
  const { data: clients } = trpc.clients.list.useQuery();
  const { data: vehicles } = trpc.vehicles.list.useQuery();

  // Filter trips for selected driver and month
  const filteredTrips = useMemo(() => {
    if (!trips || !selectedDriver || !selectedMonth || !selectedYear) return [];
    
    return trips.filter((trip: any) => {
      if (trip.driverId !== parseInt(selectedDriver)) return false;
      
      const loadDate = new Date(trip.loadDate);
      return loadDate.getMonth() + 1 === parseInt(selectedMonth) && 
             loadDate.getFullYear() === parseInt(selectedYear);
    });
  }, [trips, selectedDriver, selectedMonth, selectedYear]);

  // Calculate statistics
  const stats = useMemo(() => {
    const totalTrips = filteredTrips.length;
    const completedTrips = filteredTrips.filter((t: any) => t.status === 'completed').length;
    const inProgressTrips = filteredTrips.filter((t: any) => t.status === 'in_progress').length;
    const cancelledTrips = filteredTrips.filter((t: any) => t.status === 'cancelled').length;
    
    const totalDistance = filteredTrips.reduce((sum: number, t: any) => sum + (t.actualDistance || 0), 0);
    const avgDuration = totalTrips > 0 
      ? Math.round(filteredTrips.reduce((sum: number, t: any) => sum + (t.tripDuration || 0), 0) / totalTrips)
      : 0;
    
    const onTimeTrips = filteredTrips.filter((t: any) => (t.varianceDays || 0) <= 0).length;
    const delayedTrips = filteredTrips.filter((t: any) => (t.varianceDays || 0) > 0).length;
    
    const totalAllowance = 5000; // Base allowance
    const performanceScore = totalTrips > 0 ? Math.round((onTimeTrips / totalTrips) * 100) : 0;
    const performanceBonus = Math.round((performanceScore / 100) * totalAllowance);
    const totalEarnings = totalAllowance + performanceBonus;
    
    return {
      totalTrips,
      completedTrips,
      inProgressTrips,
      cancelledTrips,
      totalDistance,
      avgDuration,
      onTimeTrips,
      delayedTrips,
      totalAllowance,
      performanceScore,
      performanceBonus,
      totalEarnings
    };
  }, [filteredTrips]);

  const selectedDriverData = drivers?.find((d: any) => d.id === parseInt(selectedDriver));

  const handleExportPDF = () => {
    if (!selectedDriverData || filteredTrips.length === 0 || !reportRef.current) {
      toast.error("⚠️ No data to export");
      return;
    }

    const monthName = months.find(m => m.value === selectedMonth)?.label || "";
    const filename = `Driver_Summary_${selectedDriverData.fullName}_${monthName}_${selectedYear}.pdf`;

    const opt = {
      margin: [10, 10],
      filename: filename,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, letterRendering: true },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    html2pdf().set(opt).from(reportRef.current).save().then(() => {
      toast.success("✅ PDF exported successfully!");
    }).catch((error: any) => {
      console.error("PDF export error:", error);
      toast.error("❌ Failed to export PDF");
    });
  };

  const handleExportExcel = () => {
    if (!selectedDriverData || filteredTrips.length === 0) {
      toast.error("⚠️ No data to export");
      return;
    }

    const monthName = months.find(m => m.value === selectedMonth)?.label || "";
    
    // Create workbook
    const wb = XLSX.utils.book_new();
    
    // Sheet 1: Summary
    const summaryData = [
      ["Driver Monthly Summary Report"],
      [`${monthName} ${selectedYear}`],
      [],
      ["Driver Information"],
      ["Name", selectedDriverData.fullName],
      ["License No", selectedDriverData.licenseNo || 'N/A'],
      ["Nationality", selectedDriverData.nationality || 'N/A'],
      ["Performance Score", `${stats.performanceScore}%`],
      [],
      ["Performance Statistics"],
      ["Metric", "Value"],
      ["Total Trips", stats.totalTrips],
      ["Completed Trips", stats.completedTrips],
      ["In Progress", stats.inProgressTrips],
      ["Cancelled", stats.cancelledTrips],
      ["On-Time Trips", stats.onTimeTrips],
      ["Delayed Trips", stats.delayedTrips],
      ["Total Distance (km)", stats.totalDistance],
      ["Average Duration (days)", stats.avgDuration],
      [],
      ["Financial Summary"],
      ["Base Allowances (SAR)", stats.totalAllowance],
      ["Performance Bonus (SAR)", stats.performanceBonus],
      ["Total Earnings (SAR)", stats.totalEarnings],
    ];
    
    const ws1 = XLSX.utils.aoa_to_sheet(summaryData);
    
    // Style the summary sheet
    ws1['!cols'] = [{ wch: 25 }, { wch: 20 }];
    
    XLSX.utils.book_append_sheet(wb, ws1, "Summary");
    
    // Sheet 2: Detailed Trips
    const tripHeaders = [
      "Trip Code",
      "Load Date",
      "Delivery Date",
      "Client",
      "Route",
      "Vehicle",
      "Distance (km)",
      "Duration (days)",
      "Variance (days)",
      "Status",
      "Planned Qty",
      "Delivered Qty",
      "Difference"
    ];
    
    const tripRows = filteredTrips.map((trip: any) => {
      const route = routes?.find((r: any) => r.id === trip.routeId);
      const client = clients?.find((c: any) => c.id === trip.clientId);
      const vehicle = vehicles?.find((v: any) => v.id === trip.vehicleId);
      
      return [
        trip.tripCode || "-",
        trip.loadDate ? new Date(trip.loadDate).toLocaleDateString() : "-",
        trip.deliveryDate ? new Date(trip.deliveryDate).toLocaleDateString() : "-",
        client?.clientName || "-",
        route ? `${route.origin} → ${route.destination}` : "-",
        vehicle?.plateNo || "-",
        trip.actualDistance || "-",
        trip.tripDuration || "-",
        trip.varianceDays !== null ? trip.varianceDays : "-",
        trip.status || "-",
        trip.plannedQuantity || "-",
        trip.deliveredQuantity || "-",
        trip.quantityDifference !== null ? trip.quantityDifference : "-"
      ];
    });
    
    const ws2 = XLSX.utils.aoa_to_sheet([tripHeaders, ...tripRows]);
    
    // Auto-size columns
    ws2['!cols'] = [
      { wch: 18 }, // Trip Code
      { wch: 12 }, // Load Date
      { wch: 12 }, // Delivery Date
      { wch: 15 }, // Client
      { wch: 25 }, // Route
      { wch: 12 }, // Vehicle
      { wch: 12 }, // Distance
      { wch: 12 }, // Duration
      { wch: 12 }, // Variance
      { wch: 12 }, // Status
      { wch: 12 }, // Planned Qty
      { wch: 12 }, // Delivered Qty
      { wch: 12 }  // Difference
    ];
    
    XLSX.utils.book_append_sheet(wb, ws2, "Detailed Trips");
    
    // Save Excel file
    const filename = `Driver_Summary_${selectedDriverData.fullName}_${monthName}_${selectedYear}.xlsx`;
    XLSX.writeFile(wb, filename);
    
    toast.success("✅ Excel exported successfully!");
  };

  const months = [
    { value: "1", label: "January" },
    { value: "2", label: "February" },
    { value: "3", label: "March" },
    { value: "4", label: "April" },
    { value: "5", label: "May" },
    { value: "6", label: "June" },
    { value: "7", label: "July" },
    { value: "8", label: "August" },
    { value: "9", label: "September" },
    { value: "10", label: "October" },
    { value: "11", label: "November" },
    { value: "12", label: "December" },
  ];

  const years = Array.from({ length: 5 }, (_, i) => currentYear - i);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Calendar className="h-8 w-8 text-blue-600" />
            Driver Monthly Summary Report
          </h1>
          <p className="text-muted-foreground mt-1">
            Generate comprehensive monthly performance reports for drivers
          </p>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Report Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Driver *</label>
              <Select value={selectedDriver} onValueChange={setSelectedDriver}>
                <SelectTrigger>
                  <SelectValue placeholder="Select driver..." />
                </SelectTrigger>
                <SelectContent>
                  {drivers?.map((driver: any) => (
                    <SelectItem key={driver.id} value={driver.id.toString()}>
                      {driver.fullName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Month *</label>
              <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {months.map((month) => (
                    <SelectItem key={month.value} value={month.value}>
                      {month.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Year *</label>
              <Select value={selectedYear} onValueChange={setSelectedYear}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {years.map((year) => (
                    <SelectItem key={year} value={year.toString()}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-end gap-2">
              <Button onClick={handleExportPDF} variant="outline" className="flex-1">
                <FileText className="mr-2 h-4 w-4" />
                PDF
              </Button>
              <Button onClick={handleExportExcel} variant="outline" className="flex-1">
                <FileSpreadsheet className="mr-2 h-4 w-4" />
                Excel
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Report Content */}
      {selectedDriverData && filteredTrips.length > 0 ? (
        <div ref={reportRef} className="space-y-6 bg-white p-8" style={{ fontFamily: 'Arial, sans-serif' }}>
          {/* Driver Header */}
          <div className="flex items-start justify-between border-b pb-4">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-full bg-blue-600 flex items-center justify-center text-white text-2xl font-bold">
                {selectedDriverData.fullName.charAt(0)}
              </div>
              <div>
                <h2 className="text-2xl font-bold">{selectedDriverData.fullName}</h2>
                <div className="flex items-center gap-4 text-sm text-gray-600 mt-1">
                  <span>🌍 {selectedDriverData.nationality || 'ksa'}</span>
                  <span>🆔 License: {selectedDriverData.licenseNo || 'N/A'}</span>
                  <span>📅 {months.find(m => m.value === selectedMonth)?.label} {selectedYear}</span>
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm text-gray-600">Performance Score</div>
              <div className={cn(
                "text-4xl font-bold",
                stats.performanceScore >= 90 ? "text-green-600" :
                stats.performanceScore >= 70 ? "text-yellow-600" : "text-red-600"
              )}>
                {stats.performanceScore}%
              </div>
            </div>
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-4 gap-4">
            <div className="bg-blue-50 p-4 rounded-lg">
              <div className="text-sm text-gray-600 mb-1">Total Trips</div>
              <div className="text-3xl font-bold text-blue-600">{stats.totalTrips}</div>
              <div className="text-xs text-green-600 mt-1">✅ {stats.completedTrips} completed</div>
            </div>
            <div className="bg-green-50 p-4 rounded-lg">
              <div className="text-sm text-gray-600 mb-1">Total Distance</div>
              <div className="text-3xl font-bold text-green-600">{stats.totalDistance}</div>
              <div className="text-xs text-gray-600 mt-1">kilometers</div>
            </div>
            <div className="bg-purple-50 p-4 rounded-lg">
              <div className="text-sm text-gray-600 mb-1">Avg Duration</div>
              <div className="text-3xl font-bold text-purple-600">{stats.avgDuration}</div>
              <div className="text-xs text-gray-600 mt-1">days per trip</div>
            </div>
            <div className="bg-yellow-50 p-4 rounded-lg">
              <div className="text-sm text-gray-600 mb-1">Total Earnings</div>
              <div className="text-3xl font-bold text-yellow-600">{stats.totalEarnings}</div>
              <div className="text-xs text-gray-600 mt-1">SAR</div>
            </div>
          </div>

          {/* Trip Status & Financial Breakdown */}
          <div className="grid grid-cols-2 gap-6">
            <div className="border rounded-lg p-4">
              <h3 className="font-bold mb-4 flex items-center gap-2">
                📊 Trip Status Breakdown
              </h3>
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Completed</span>
                    <span className="font-bold">{stats.completedTrips}</span>
                  </div>
                  <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-green-500" 
                      style={{ width: `${(stats.completedTrips / stats.totalTrips) * 100}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>In Progress</span>
                    <span className="font-bold">{stats.inProgressTrips}</span>
                  </div>
                  <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-blue-500" 
                      style={{ width: `${(stats.inProgressTrips / stats.totalTrips) * 100}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Cancelled</span>
                    <span className="font-bold">{stats.cancelledTrips}</span>
                  </div>
                  <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gray-500" 
                      style={{ width: `${(stats.cancelledTrips / stats.totalTrips) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="border rounded-lg p-4">
              <h3 className="font-bold mb-4 flex items-center gap-2">
                💰 Financial Breakdown
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Base Allowances</span>
                  <span className="font-bold">{stats.totalAllowance} SAR</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Performance Bonus ({stats.performanceScore}%)</span>
                  <span className="font-bold text-green-600">+{stats.performanceBonus} SAR</span>
                </div>
                <div className="border-t pt-2 flex justify-between">
                  <span className="font-bold">Total Earnings</span>
                  <span className="font-bold text-blue-600 text-lg">{stats.totalEarnings} SAR</span>
                </div>
              </div>
            </div>
          </div>

          {/* On-Time Performance */}
          <div className="border rounded-lg p-4">
            <h3 className="font-bold mb-4 flex items-center gap-2">
              ⏱️ On-Time Performance
            </h3>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="bg-green-50 p-4 rounded-lg">
                <div className="text-3xl font-bold text-green-600">{stats.onTimeTrips}</div>
                <div className="text-sm text-gray-600 mt-1">On Time / Early</div>
              </div>
              <div className="bg-red-50 p-4 rounded-lg">
                <div className="text-3xl font-bold text-red-600">{stats.delayedTrips}</div>
                <div className="text-sm text-gray-600 mt-1">Delayed</div>
              </div>
              <div className="bg-blue-50 p-4 rounded-lg">
                <div className="text-3xl font-bold text-blue-600">{stats.performanceScore}%</div>
                <div className="text-sm text-gray-600 mt-1">Success Rate</div>
              </div>
            </div>
          </div>

          {/* Detailed Trip List */}
          <div className="border rounded-lg p-4">
            <h3 className="font-bold mb-4 flex items-center gap-2">
              📋 Detailed Trip List ({filteredTrips.length} trips)
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-blue-600 text-white">
                    <th className="border p-2 text-left">Trip Code</th>
                    <th className="border p-2 text-left">Date</th>
                    <th className="border p-2 text-left">Client</th>
                    <th className="border p-2 text-left">Route</th>
                    <th className="border p-2 text-left">Vehicle</th>
                    <th className="border p-2 text-right">Distance</th>
                    <th className="border p-2 text-right">Duration</th>
                    <th className="border p-2 text-right">Variance</th>
                    <th className="border p-2 text-center">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTrips.map((trip: any, index: number) => {
                    const route = routes?.find((r: any) => r.id === trip.routeId);
                    const client = clients?.find((c: any) => c.id === trip.clientId);
                    const vehicle = vehicles?.find((v: any) => v.id === trip.vehicleId);
                    
                    return (
                      <tr key={trip.id} className={index % 2 === 0 ? "bg-gray-50" : "bg-white"}>
                        <td className="border p-2">{trip.tripCode || "-"}</td>
                        <td className="border p-2">
                          {trip.loadDate ? new Date(trip.loadDate).toLocaleDateString() : "-"}
                        </td>
                        <td className="border p-2">{client?.clientName || "-"}</td>
                        <td className="border p-2">
                          {route ? `${route.origin} → ${route.destination}` : "-"}
                        </td>
                        <td className="border p-2">{vehicle?.plateNo || "-"}</td>
                        <td className="border p-2 text-right">{trip.actualDistance || "-"} km</td>
                        <td className="border p-2 text-right">{trip.tripDuration || "-"} days</td>
                        <td className="border p-2 text-right">
                          {trip.varianceDays !== null ? 
                            `${trip.varianceDays > 0 ? '+' : ''}${trip.varianceDays}d` : "-"}
                        </td>
                        <td className="border p-2 text-center">
                          <span className={cn(
                            "px-2 py-1 rounded-full text-xs",
                            trip.status === 'completed' ? "bg-green-100 text-green-800" :
                            trip.status === 'in_progress' ? "bg-blue-100 text-blue-800" :
                            trip.status === 'planned' ? "bg-yellow-100 text-yellow-800" :
                            "bg-gray-100 text-gray-800"
                          )}>
                            {trip.status || "-"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Footer */}
          <div className="text-center text-xs text-gray-500 border-t pt-4">
            Generated on {new Date().toLocaleString()} | Fleet Mini-TMS
          </div>
        </div>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <User className="h-16 w-16 text-gray-400 mb-4" />
            <p className="text-gray-600">Please select a driver to view the monthly summary</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

