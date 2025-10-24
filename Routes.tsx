import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

export default function Routes() {
  const [open, setOpen] = useState(false);
  const [editingRoute, setEditingRoute] = useState<any>(null);
  
  const { data: routes, isLoading, refetch } = trpc.routes.list.useQuery();
  const { data: clients } = trpc.clients.list.useQuery();
  
  const createMutation = trpc.routes.create.useMutation({
    onSuccess: () => {
      toast.success("Route created successfully");
      refetch();
      setOpen(false);
      resetForm();
    },
    onError: (error) => {
      toast.error("Failed to create route: " + error.message);
    },
  });

  const updateMutation = trpc.routes.update.useMutation({
    onSuccess: () => {
      toast.success("Route updated successfully");
      refetch();
      setOpen(false);
      setEditingRoute(null);
      resetForm();
    },
    onError: (error) => {
      toast.error("Failed to update route: " + error.message);
    },
  });

  const deleteMutation = trpc.routes.delete.useMutation({
    onSuccess: () => {
      toast.success("Route deleted successfully");
      refetch();
    },
    onError: (error) => {
      toast.error("Failed to delete route: " + error.message);
    },
  });

  const [formData, setFormData] = useState({
    routeCode: "",
    clientId: "",
    origin: "",
    destination: "",
    distanceKm: "",
    expectedTimeHours: "",
    routeType: "one_way" as "one_way" | "round_trip" | "within_city",
    driverAllowanceLoaded: "",
    driverAllowanceEmpty: "",
    notes: "",
    status: "active" as "active" | "inactive",
  });

  const resetForm = () => {
    setFormData({
      routeCode: "",
      clientId: "",
      origin: "",
      destination: "",
      distanceKm: "",
      expectedTimeHours: "",
      routeType: "one_way",
      driverAllowanceLoaded: "",
      driverAllowanceEmpty: "",
      notes: "",
      status: "active",
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.routeCode || !formData.origin || !formData.destination || !formData.distanceKm || !formData.driverAllowanceLoaded) {
      toast.error("Please fill in all required fields");
      return;
    }

    const data = {
      routeCode: formData.routeCode,
      clientId: formData.clientId && formData.clientId !== "none" ? parseInt(formData.clientId) : undefined,
      origin: formData.origin,
      destination: formData.destination,
      distanceKm: parseInt(formData.distanceKm),
      expectedTimeHours: formData.expectedTimeHours ? parseInt(formData.expectedTimeHours) : undefined,
      routeType: formData.routeType,
      driverAllowanceLoaded: parseInt(formData.driverAllowanceLoaded),
      driverAllowanceEmpty: formData.driverAllowanceEmpty ? parseInt(formData.driverAllowanceEmpty) : undefined,
      notes: formData.notes || undefined,
      status: formData.status,
    };

    if (editingRoute) {
      updateMutation.mutate({ id: editingRoute.id, ...data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (route: any) => {
    setEditingRoute(route);
    setFormData({
      routeCode: route.routeCode || "",
      clientId: route.clientId?.toString() || "",
      origin: route.origin || "",
      destination: route.destination || "",
      distanceKm: route.distanceKm?.toString() || "",
      expectedTimeHours: route.expectedTimeHours?.toString() || "",
      routeType: route.routeType || "one_way",
      driverAllowanceLoaded: route.driverAllowanceLoaded?.toString() || "",
      driverAllowanceEmpty: route.driverAllowanceEmpty?.toString() || "",
      notes: route.notes || "",
      status: route.status || "active",
    });
    setOpen(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this route?")) {
      deleteMutation.mutate({ id });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Routes</h1>
          <p className="text-slate-600 mt-2">Manage transportation routes</p>
        </div>
        <Dialog open={open} onOpenChange={(isOpen) => {
          setOpen(isOpen);
          if (!isOpen) {
            setEditingRoute(null);
            resetForm();
          }
        }}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Add Route
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingRoute ? "Edit Route" : "Add New Route"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>رمز المسار (Route Code) *</Label>
                  <Input
                    value={formData.routeCode}
                    onChange={(e) => setFormData({ ...formData, routeCode: e.target.value })}
                    placeholder="JUB-RYD-001"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>العميل (Client)</Label>
                  <Select value={formData.clientId || "none"} onValueChange={(value) => setFormData({ ...formData, clientId: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select client (optional)" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {clients?.map((client) => (
                        <SelectItem key={client.id} value={client.id.toString()}>
                          {client.clientName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>نقطة البداية (Origin) *</Label>
                  <Input
                    value={formData.origin}
                    onChange={(e) => setFormData({ ...formData, origin: e.target.value })}
                    placeholder="الجبيل"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>الوجهة (Destination) *</Label>
                  <Input
                    value={formData.destination}
                    onChange={(e) => setFormData({ ...formData, destination: e.target.value })}
                    placeholder="الرياض"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>المسافة (كم) (Distance KM) *</Label>
                  <Input
                    type="number"
                    value={formData.distanceKm}
                    onChange={(e) => setFormData({ ...formData, distanceKm: e.target.value })}
                    placeholder="450"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>الزمن المتوقع (ساعات) (Expected Time)</Label>
                  <Input
                    type="number"
                    value={formData.expectedTimeHours}
                    onChange={(e) => setFormData({ ...formData, expectedTimeHours: e.target.value })}
                    placeholder="6"
                  />
                </div>

                <div className="space-y-2">
                  <Label>نوع المسار (Route Type) *</Label>
                  <Select value={formData.routeType} onValueChange={(value: any) => setFormData({ ...formData, routeType: value })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="one_way">ذهاب فقط (One Way)</SelectItem>
                      <SelectItem value="round_trip">ذهاب وعودة (Round Trip)</SelectItem>
                      <SelectItem value="within_city">داخل المدينة (Within City)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>بدل السائق (محمّل) (Loaded Allowance) *</Label>
                  <Input
                    type="number"
                    value={formData.driverAllowanceLoaded}
                    onChange={(e) => setFormData({ ...formData, driverAllowanceLoaded: e.target.value })}
                    placeholder="500"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>بدل السائق (فارغ) (Empty Allowance)</Label>
                  <Input
                    type="number"
                    value={formData.driverAllowanceEmpty}
                    onChange={(e) => setFormData({ ...formData, driverAllowanceEmpty: e.target.value })}
                    placeholder="300"
                  />
                </div>

                <div className="space-y-2">
                  <Label>الحالة (Status) *</Label>
                  <Select value={formData.status} onValueChange={(value: any) => setFormData({ ...formData, status: value })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2 col-span-2">
                  <Label>ملاحظات (Notes)</Label>
                  <Textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="منع مرور الشاحنات بعد 10 م"
                    rows={3}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                  {editingRoute ? "Update" : "Create"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="bg-white rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Route Code</TableHead>
              <TableHead>Origin</TableHead>
              <TableHead>Destination</TableHead>
              <TableHead>Distance (KM)</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Allowance (Loaded)</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8">Loading...</TableCell>
              </TableRow>
            ) : routes && routes.length > 0 ? (
              routes.map((route: any) => {
                const client = clients?.find(c => c.id === route.clientId);
                return (
                  <TableRow key={route.id}>
                    <TableCell className="font-medium">{route.routeCode}</TableCell>
                    <TableCell>{route.origin}</TableCell>
                    <TableCell>{route.destination}</TableCell>
                    <TableCell>{route.distanceKm} km</TableCell>
                    <TableCell>
                      {route.routeType === "one_way" ? "One Way" : 
                       route.routeType === "round_trip" ? "Round Trip" : "Within City"}
                    </TableCell>
                    <TableCell>{route.driverAllowanceLoaded}</TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        route.status === "active" ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"
                      }`}>
                        {route.status}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button variant="ghost" size="sm" onClick={() => handleEdit(route)}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDelete(route.id)}>
                          <Trash2 className="w-4 h-4 text-red-600" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8 text-slate-500">
                  No routes found
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

