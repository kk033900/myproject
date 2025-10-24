import { useState, useMemo, useRef } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Download, FileText, FileSpreadsheet, Code, User, TrendingUp, Clock, MapPin, DollarSign, Award, Calendar } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
// Removed html2canvas and jsPDF - using browser's native print instead
import * as XLSX from "xlsx";

// Helper function to calculate duration in days between two dates
const calculateDuration = (startDate: string | Date | null, endDate: string | Date | null): number | null => {
  if (!startDate || !endDate) return null;
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (isNaN(start.getTime()) || isNaN(end.getTime())) return null;
  const diffTime = Math.abs(end.getTime() - start.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
};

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
    
    // Step 1: Total Distance - only count trips with actualDistance
    const totalDistance = filteredTrips.reduce((sum: number, t: any) => sum + (t.actualDistance || 0), 0);
    
    // Step 2: Avg Duration - calculate from actual dates
    const tripsWithDuration = filteredTrips.filter((t: any) => t.loadDate && t.deliveryDate);
    const totalDuration = tripsWithDuration.reduce((sum: number, t: any) => {
      const loadDate = new Date(t.loadDate);
      const deliveryDate = new Date(t.deliveryDate);
      const durationDays = Math.ceil((deliveryDate.getTime() - loadDate.getTime()) / (1000 * 60 * 60 * 24));
      return sum + durationDays;
    }, 0);
    const avgDuration = tripsWithDuration.length > 0 
      ? Math.round(totalDuration / tripsWithDuration.length)
      : 0;
    
    // Step 3: Performance Score - based on completion rate (realistic)
    // Since varianceDays is NULL for all trips, use completion rate as performance metric
    const performanceScore = totalTrips > 0 
      ? Math.round((completedTrips / totalTrips) * 100)
      : 0;
    
    // Calculate on-time trips (only for trips with actual variance data)
    const tripsWithVariance = filteredTrips.filter((t: any) => t.varianceDays !== null && t.varianceDays !== undefined);
    const onTimeTrips = tripsWithVariance.filter((t: any) => t.varianceDays <= 0).length;
    const delayedTrips = tripsWithVariance.filter((t: any) => t.varianceDays > 0).length;
    
    // Step 4: Base Allowance - detailed breakdown by trip type
    let loadedTripsCount = 0;
    let emptyTripsCount = 0;
    let loadedAllowance = 0;
    let emptyAllowance = 0;
    
    filteredTrips.forEach((t: any) => {
      const route = routes?.find((r: any) => r.id === t.routeId);
      if (!route) return;
      
      // Determine if trip is loaded or empty based on deliveredQuantity
      const isLoaded = (t.deliveredQuantity || 0) > 0;
      
      if (isLoaded) {
        loadedTripsCount++;
        loadedAllowance += route.driverAllowanceLoaded || 0;
      } else {
        emptyTripsCount++;
        emptyAllowance += route.driverAllowanceEmpty || 0;
      }
    });
    
    const totalAllowance = loadedAllowance + emptyAllowance;
    const totalEarnings = totalAllowance;
    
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
      totalEarnings,
      loadedTripsCount,
      emptyTripsCount,
      loadedAllowance,
      emptyAllowance,
    };
  }, [filteredTrips, routes]);

  const selectedDriverData = drivers?.find((d: any) => d.id === parseInt(selectedDriver));

  const handleExportHTML = () => {
    if (!selectedDriverData || filteredTrips.length === 0) {
      toast.error("⚠️ No data to export");
      return;
    }

    try {
      const element = reportRef.current;
      if (!element) return;

      // Calculate stats for export
      const exportStats = {
        totalDistance: stats.totalDistance,
        avgDuration: stats.avgDuration,
        totalEarnings: stats.totalEarnings,
        completedTrips: stats.completedTrips,
        totalTrips: stats.totalTrips
      };

      // Create a complete HTML document
      const htmlContent = `
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Driver Summary - ${selectedDriverData.fullName} - ${months.find(m => m.value === selectedMonth)?.label} ${selectedYear}</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      background: #f5f5f5;
      padding: 20px;
      line-height: 1.6;
    }
    .container {
      max-width: 1200px;
      margin: 0 auto;
      background: white;
      padding: 30px;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    h1 {
      color: #2563eb;
      margin-bottom: 10px;
      font-size: 28px;
    }
    h2 {
      color: #1e40af;
      margin: 20px 0 10px;
      font-size: 20px;
      border-bottom: 2px solid #3b82f6;
      padding-bottom: 5px;
    }
    .header {
      background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
      color: white;
      padding: 20px;
      border-radius: 8px;
      margin-bottom: 20px;
    }
    .driver-info {
      display: flex;
      align-items: center;
      gap: 15px;
      margin-bottom: 20px;
    }
    .driver-avatar {
      width: 60px;
      height: 60px;
      background: #3b82f6;
      color: white;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 24px;
      font-weight: bold;
    }
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 15px;
      margin: 20px 0;
    }
    .stat-card {
      background: #f0f9ff;
      padding: 15px;
      border-radius: 8px;
      border-left: 4px solid #3b82f6;
    }
    .stat-label {
      color: #64748b;
      font-size: 14px;
      margin-bottom: 5px;
    }
    .stat-value {
      color: #1e293b;
      font-size: 24px;
      font-weight: bold;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 20px 0;
    }
    th {
      background: #3b82f6;
      color: white;
      padding: 12px;
      text-align: right;
      font-weight: 600;
    }
    td {
      padding: 10px 12px;
      border-bottom: 1px solid #e2e8f0;
    }
    tr:hover {
      background: #f8fafc;
    }
    .status-badge {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 12px;
      font-size: 12px;
      font-weight: 600;
    }
    .status-completed { background: #dcfce7; color: #166534; }
    .status-planned { background: #fef3c7; color: #92400e; }
    .status-in-progress { background: #dbeafe; color: #1e40af; }
    .footer {
      margin-top: 30px;
      padding-top: 20px;
      border-top: 2px solid #e2e8f0;
      text-align: center;
      color: #64748b;
      font-size: 14px;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>📊 Driver Monthly Summary Report</h1>
      <p>Generated on ${new Date().toLocaleDateString('ar-SA')}</p>
    </div>
    
    <div class="driver-info">
      <div class="driver-avatar">${selectedDriverData.fullName.charAt(0).toUpperCase()}</div>
      <div>
        <h2 style="margin: 0; color: #1e293b;">${selectedDriverData.fullName}</h2>
        <p style="color: #64748b;">🌍 ${selectedDriverData.nationality} | 🆔 License: ${selectedDriverData.licenseNo} | 📅 ${months.find(m => m.value === selectedMonth)?.label} ${selectedYear}</p>
      </div>
    </div>

    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-label">Total Trips</div>
        <div class="stat-value">${exportStats.totalTrips}</div>
        <div style="color: #22c55e; font-size: 14px;">✅ ${exportStats.completedTrips} completed</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Total Distance</div>
        <div class="stat-value">${exportStats.totalDistance.toLocaleString()}</div>
        <div style="color: #64748b; font-size: 14px;">kilometers</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Avg Duration</div>
        <div class="stat-value">${exportStats.avgDuration}</div>
        <div style="color: #64748b; font-size: 14px;">days per trip</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Total Earnings</div>
        <div class="stat-value">${exportStats.totalEarnings.toLocaleString()}</div>
        <div style="color: #64748b; font-size: 14px;">SAR</div>
      </div>
    </div>

    <h2>📋 Detailed Trip List (${filteredTrips.length} trips)</h2>
    <table>
      <thead>
        <tr>
          <th>Trip Code</th>
          <th>Date</th>
          <th>Client</th>
          <th>Route</th>
          <th>Vehicle</th>
          <th>Distance</th>
          <th>Duration</th>
          <th>Status</th>
          <th>Earnings</th>
        </tr>
      </thead>
      <tbody>
        ${filteredTrips.map((trip: any) => {
          const route = routes?.find((r: any) => r.id === trip.routeId);
          const client = trip.client;
          const vehicle = trip.vehicle;
          const distance = trip.actualDistance || trip.estimatedDistance || 0;
          const duration = trip.actualDuration || 0;
          const earnings = trip.driverAllowance || 0;
          
          return `
            <tr>
              <td><strong>${trip.tripCode}</strong></td>
              <td>${new Date(trip.tripDate).toLocaleDateString('ar-SA')}</td>
              <td>${client?.name || '-'}</td>
              <td>${route?.origin || '-'} → ${route?.destination || '-'}</td>
              <td>${vehicle?.plateNumber || '-'}</td>
              <td>${distance > 0 ? distance + ' km' : '-'}</td>
              <td>${duration > 0 ? duration + ' days' : '-'}</td>
              <td><span class="status-badge status-${trip.status}">${trip.status}</span></td>
              <td>${earnings > 0 ? earnings + ' SAR' : '-'}</td>
            </tr>
          `;
        }).join('')}
      </tbody>
    </table>

    <div class="footer">
      <p><strong>Fleet Mini-TMS</strong> - Transport Management System</p>
      <p>This report was generated automatically</p>
    </div>
  </div>
</body>
</html>
      `;

      // Create blob and download
      const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const monthName = months.find(m => m.value === selectedMonth)?.label || "";
      link.download = `Driver_Summary_${selectedDriverData.fullName}_${monthName}_${selectedYear}.html`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success("✅ HTML file exported successfully!");
    } catch (error) {
      console.error('HTML export error:', error);
      toast.error("❌ Failed to export HTML");
    }
  };

  const handleExportPDF = () => {
    if (!selectedDriverData || filteredTrips.length === 0) {
      toast.error("⚠️ No data to export");
      return;
    }

    // Add print-specific styles
    const printStyles = document.createElement('style');
    printStyles.id = 'driver-summary-print-styles';
    printStyles.textContent = `
      @media print {
        /* Hide navigation and other UI elements */
        nav, header, footer, .sidebar, button, .no-print {
          display: none !important;
        }
        
        /* Hide the filters card */
        .print-hide {
          display: none !important;
        }
        
        /* Ensure report content is visible */
        .print-content {
          display: block !important;
          margin: 0 !important;
          padding: 20px !important;
          width: 100% !important;
          max-width: 100% !important;
        }
        
        /* Reset body for print */
        body {
          background: white !important;
          margin: 0 !important;
          padding: 0 !important;
        }
        
        /* Ensure proper page breaks */
        .page-break {
          page-break-after: always;
        }
        
        /* Optimize for print */
        * {
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        
        /* Make sure tables print properly */
        table {
          page-break-inside: auto;
        }
        
        tr {
          page-break-inside: avoid;
          page-break-after: auto;
        }
      }
    `;
    
    // Add styles to document
    if (!document.getElementById('driver-summary-print-styles')) {
      document.head.appendChild(printStyles);
    }
    
    // Add class to report element for print targeting
    const element = reportRef.current;
    if (element) {
      element.classList.add('print-content');
    }
    
    // Show info toast
    toast.info("📄 جاري فتح نافذة الطباعة... احفظ كملف PDF من نافذة الطباعة");
    
    // Trigger print
    setTimeout(() => {
      window.print();
    }, 500);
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
      <Card className="print-hide">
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

            <div className="grid grid-cols-3 gap-2">
              <Button onClick={handleExportPDF} variant="outline">
                <FileText className="mr-2 h-4 w-4" />
                PDF
              </Button>
              <Button onClick={handleExportHTML} variant="outline">
                <Code className="mr-2 h-4 w-4" />
                HTML
              </Button>
              <Button onClick={handleExportExcel} variant="outline">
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
                    <span className="flex items-center gap-2">
                      <span className="w-3 h-3 bg-green-500 rounded-full"></span>
                      Completed
                    </span>
                    <span className="font-bold">
                      {stats.completedTrips} <span className="text-gray-500 font-normal">({Math.round((stats.completedTrips / stats.totalTrips) * 100)}%)</span>
                    </span>
                  </div>
                  <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-green-500 transition-all duration-500" 
                      style={{ width: `${(stats.completedTrips / stats.totalTrips) * 100}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="flex items-center gap-2">
                      <span className="w-3 h-3 bg-blue-500 rounded-full"></span>
                      In Progress
                    </span>
                    <span className="font-bold">
                      {stats.inProgressTrips} <span className="text-gray-500 font-normal">({Math.round((stats.inProgressTrips / stats.totalTrips) * 100)}%)</span>
                    </span>
                  </div>
                  <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-blue-500 transition-all duration-500" 
                      style={{ width: `${(stats.inProgressTrips / stats.totalTrips) * 100}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="flex items-center gap-2">
                      <span className="w-3 h-3 bg-gray-500 rounded-full"></span>
                      Cancelled
                    </span>
                    <span className="font-bold">
                      {stats.cancelledTrips} <span className="text-gray-500 font-normal">({Math.round((stats.cancelledTrips / stats.totalTrips) * 100)}%)</span>
                    </span>
                  </div>
                  <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gray-500 transition-all duration-500" 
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
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">🚛 Loaded Trips ({stats.loadedTripsCount})</span>
                  <span className="font-semibold">{stats.loadedAllowance} SAR</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">📦 Empty Trips ({stats.emptyTripsCount})</span>
                  <span className="font-semibold">{stats.emptyAllowance} SAR</span>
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
                    <th className="border p-2 text-right">💰 Earnings</th>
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
                        <td className="border p-2 text-right">
                          {(() => {
                            const calculatedDuration = calculateDuration(trip.loadDate, trip.deliveryDate);
                            const duration = trip.tripDuration || calculatedDuration;
                            return duration ? `${duration} days` : "-";
                          })()}
                        </td>
                        <td className="border p-2 text-right">
                          {(() => {
                            const calculatedDuration = calculateDuration(trip.loadDate, trip.deliveryDate);
                            const actualDuration = trip.tripDuration || calculatedDuration;
                            
                            // Use stored variance if available
                            if (trip.varianceDays !== null && trip.varianceDays !== undefined) {
                              return (
                                <span className={trip.varianceDays > 0 ? 'text-red-600 font-semibold' : 'text-green-600 font-semibold'}>
                                  {trip.varianceDays > 0 ? '+' : ''}{trip.varianceDays}d
                                </span>
                              );
                            }
                            
                            // Calculate from route's expectedTimeHours or trip's plannedDuration
                            const plannedDuration = trip.plannedDuration || (route?.expectedTimeHours ? Math.ceil(route.expectedTimeHours / 24) : null);
                            
                            if (actualDuration && plannedDuration) {
                              const variance = actualDuration - plannedDuration;
                              return (
                                <span className={variance > 0 ? 'text-red-600 font-semibold' : 'text-green-600 font-semibold'}>
                                  {variance > 0 ? '+' : ''}{variance}d
                                </span>
                              );
                            }
                            
                            return "-";
                          })()}
                        </td>
                        <td className="border p-2 text-right font-semibold text-green-700">
                          {route ? (
                            (trip.deliveredQuantity || 0) > 0 
                              ? `${route.driverAllowanceLoaded || 0} SAR`
                              : `${route.driverAllowanceEmpty || 0} SAR`
                          ) : "-"}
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
                  {/* Summary Row */}
                  <tr className="bg-blue-50 font-bold border-t-2 border-blue-600">
                    <td className="border p-2" colSpan={3}>TOTAL</td>
                    <td className="border p-2" colSpan={2}>{stats.totalTrips} trips</td>
                    <td className="border p-2 text-right">{stats.totalDistance} km</td>
                    <td className="border p-2 text-right">{stats.avgDuration} days avg</td>
                    <td className="border p-2 text-right">-</td>
                    <td className="border p-2 text-right text-green-700">{stats.totalEarnings} SAR</td>
                    <td className="border p-2 text-center">✅ {stats.completedTrips} done</td>
                  </tr>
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

