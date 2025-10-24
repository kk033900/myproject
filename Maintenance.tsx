import { trpc } from "@/lib/trpc";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

export default function Maintenance() {
  const [open, setOpen] = useState(false);
  const [editingMaintenance, setEditingMaintenance] = useState<any>(null);
  
  const { data: maintenances, isLoading, refetch } = trpc.maintenances.list.useQuery();
  const { data: vehicles } = trpc.vehicles.list.useQuery();
  const { data: trailers } = trpc.trailers.list.useQuery();
  
  const createMutation = trpc.maintenances.create.useMutation({
    onSuccess: () => {
      toast.success("Maintenance record created successfully");
      refetch();
      setOpen(false);
      resetForm();
    },
    onError: (error) => {
      toast.error("Failed to create maintenance record: " + error.message);
    },
  });

  const updateMutation = trpc.maintenances.update.useMutation({
    onSuccess: () => {
      toast.success("Maintenance record updated successfully");
      refetch();
      setOpen(false);
      setEditingMaintenance(null);
      resetForm();
    },
    onError: (error) => {
      toast.error("Failed to update maintenance record: " + error.message);
    },
  });

  const deleteMutation = trpc.maintenances.delete.useMutation({
    onSuccess: () => {
      toast.success("Maintenance record deleted successfully");
      refetch();
    },
    onError: (error) => {
      toast.error("Failed to delete maintenance record: " + error.message);
    },
  });

  const [formData, setFormData] = useState({
    assetType: "vehicle",
    assetId: "",
    maintenanceDate: new Date().toISOString().split('T')[0],
    maintenanceType: "",
    workshopName: "",
    cost: "",
  });

  const resetForm = () => {
    setFormData({
      assetType: "vehicle",
      assetId: "",
      maintenanceDate: new Date().toISOString().split('T')[0],
      maintenanceType: "",
      workshopName: "",
      cost: "",
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.assetId) {
      toast.error("Please select an asset");
      return;
    }

    const data = {
      assetType: formData.assetType as any,
      assetId: parseInt(formData.assetId),
      maintenanceDate: new Date(formData.maintenanceDate),
      maintenanceType: formData.maintenanceType || undefined,
      workshopName: formData.workshopName || undefined,
      cost: formData.cost ? parseFloat(formData.cost) : undefined,
    };

    if (editingMaintenance) {
      updateMutation.mutate({ id: editingMaintenance.id, ...data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (maintenance: any) => {
    setEditingMaintenance(maintenance);
    setFormData({
      assetType: maintenance.assetType || "vehicle",
      assetId: maintenance.assetId?.toString() || "",
      maintenanceDate: maintenance.maintenanceDate 
        ? new Date(maintenance.maintenanceDate).toISOString().split('T')[0] 
        : new Date().toISOString().split('T')[0],
      maintenanceType: maintenance.maintenanceType || "",
      workshopName: maintenance.workshopName || "",
      cost: maintenance.cost?.toString() || "",
    });
    setOpen(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this maintenance record?")) {
      deleteMutation.mutate({ id });
    }
  };

  const getAssetOptions = () => {
    if (formData.assetType === "vehicle") {
      return vehicles?.map(v => ({ id: v.id, label: `${v.plateNo} - ${v.model}` })) || [];
    } else {
      return trailers?.map(t => ({ id: t.id, label: `${t.plateNo} - ${t.trailerType}` })) || [];
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Maintenance</h1>
          <p className="text-slate-600 mt-2">Track maintenance records</p>
        </div>
        <Dialog open={open} onOpenChange={(isOpen) => {
          setOpen(isOpen);
          if (!isOpen) {
            setEditingMaintenance(null);
            resetForm();
          }
        }}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Add Maintenance
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingMaintenance ? "Edit Maintenance Record" : "Add New Maintenance Record"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Asset Type *</Label>
                  <Select 
                    value={formData.assetType} 
                    onValueChange={(value) => setFormData({ ...formData, assetType: value, assetId: "" })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="vehicle">Vehicle</SelectItem>
                      <SelectItem value="trailer">Trailer</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Asset *</Label>
                  <Select value={formData.assetId} onValueChange={(value) => setFormData({ ...formData, assetId: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder={`Select ${formData.assetType}`} />
                    </SelectTrigger>
                    <SelectContent>
                      {getAssetOptions().map((asset) => (
                        <SelectItem key={asset.id} value={asset.id.toString()}>
                          {asset.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Maintenance Date *</Label>
                  <Input
                    type="date"
                    value={formData.maintenanceDate}
                    onChange={(e) => setFormData({ ...formData, maintenanceDate: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>Maintenance Type</Label>
                  <Input
                    value={formData.maintenanceType}
                    onChange={(e) => setFormData({ ...formData, maintenanceType: e.target.value })}
                    placeholder="e.g., Oil Change, Tire Replacement"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Workshop Name</Label>
                  <Input
                    value={formData.workshopName}
                    onChange={(e) => setFormData({ ...formData, workshopName: e.target.value })}
                    placeholder="Workshop or service center"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Cost</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={formData.cost}
                    onChange={(e) => setFormData({ ...formData, cost: e.target.value })}
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                  {editingMaintenance ? "Update" : "Create"}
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
              <TableHead>Asset Type</TableHead>
              <TableHead>Asset ID</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Workshop</TableHead>
              <TableHead>Cost</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8">Loading...</TableCell>
              </TableRow>
            ) : maintenances && maintenances.length > 0 ? (
              maintenances.map((m: any) => (
                <TableRow key={m.id}>
                  <TableCell className="font-medium capitalize">{m.assetType}</TableCell>
                  <TableCell>{m.assetId}</TableCell>
                  <TableCell>{m.maintenanceType || "-"}</TableCell>
                  <TableCell>{m.workshopName || "-"}</TableCell>
                  <TableCell>{m.cost || "-"}</TableCell>
                  <TableCell>
                    {m.maintenanceDate ? new Date(m.maintenanceDate).toLocaleDateString() : "-"}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button variant="ghost" size="sm" onClick={() => handleEdit(m)}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => handleDelete(m.id)}>
                        <Trash2 className="w-4 h-4 text-red-600" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-slate-500">
                  No maintenance records found
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

