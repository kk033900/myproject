import { trpc } from "@/lib/trpc";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useState } from "react";
import { Plus, Pencil, Trash2, Check, ChevronsUpDown } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function Fuel() {
  const [open, setOpen] = useState(false);
  const [editingFuel, setEditingFuel] = useState<any>(null);
  const [vehicleOpen, setVehicleOpen] = useState(false);
  
  const { data: fuels, isLoading, refetch } = trpc.fuels.list.useQuery();
  const { data: vehicles } = trpc.vehicles.list.useQuery();
  const { data: drivers } = trpc.drivers.list.useQuery();
  
  const createMutation = trpc.fuels.create.useMutation({
    onSuccess: () => {
      toast.success("Fuel record created successfully");
      refetch();
      setOpen(false);
      resetForm();
    },
    onError: (error) => {
      toast.error("Failed to create fuel record: " + error.message);
    },
  });

  const updateMutation = trpc.fuels.update.useMutation({
    onSuccess: () => {
      toast.success("Fuel record updated successfully");
      refetch();
      setOpen(false);
      setEditingFuel(null);
      resetForm();
    },
    onError: (error) => {
      toast.error("Failed to update fuel record: " + error.message);
    },
  });

  const deleteMutation = trpc.fuels.delete.useMutation({
    onSuccess: () => {
      toast.success("Fuel record deleted successfully");
      refetch();
    },
    onError: (error) => {
      toast.error("Failed to delete fuel record: " + error.message);
    },
  });

  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    vehicleId: "",
    driverId: "",
    quantityLiters: "",
    totalAmount: "",
    station: "",
  });

  const resetForm = () => {
    setFormData({
      date: new Date().toISOString().split('T')[0],
      vehicleId: "",
      driverId: "",
      quantityLiters: "",
      totalAmount: "",
      station: "",
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.vehicleId || !formData.driverId || !formData.quantityLiters || !formData.totalAmount) {
      toast.error("Please fill in all required fields");
      return;
    }

    const data = {
      date: new Date(formData.date),
      vehicleId: parseInt(formData.vehicleId),
      driverId: parseInt(formData.driverId),
      tripId: undefined,
      quantityLiters: parseFloat(formData.quantityLiters),
      totalAmount: parseFloat(formData.totalAmount),
      station: formData.station || undefined,
    };

    if (editingFuel) {
      updateMutation.mutate({ id: editingFuel.id, ...data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (fuel: any) => {
    setEditingFuel(fuel);
    setFormData({
      date: fuel.date ? new Date(fuel.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      vehicleId: fuel.vehicleId?.toString() || "",
      driverId: fuel.driverId?.toString() || "",
      quantityLiters: fuel.quantityLiters?.toString() || "",
      totalAmount: fuel.totalAmount?.toString() || "",
      station: fuel.station || "",
    });
    setOpen(true);
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this fuel record?")) {
      deleteMutation.mutate({ id });
    }
  };

  const selectedVehicle = vehicles?.find(v => v.id.toString() === formData.vehicleId);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Fuel Records</h1>
          <p className="text-slate-600 mt-2">Track fuel consumption</p>
        </div>
        <Dialog open={open} onOpenChange={(isOpen) => {
          setOpen(isOpen);
          if (!isOpen) {
            setEditingFuel(null);
            resetForm();
          }
        }}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Add Fuel Record
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingFuel ? "Edit Fuel Record" : "Add New Fuel Record"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Date *</Label>
                  <Input
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>Vehicle *</Label>
                  <Popover open={vehicleOpen} onOpenChange={setVehicleOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={vehicleOpen}
                        className="w-full justify-between"
                      >
                        {selectedVehicle
                          ? `${selectedVehicle.plateNo} - ${selectedVehicle.model}`
                          : "Select vehicle..."}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[400px] p-0">
                      <Command>
                        <CommandInput placeholder="Search vehicle..." />
                        <CommandList>
                          <CommandEmpty>No vehicle found.</CommandEmpty>
                          <CommandGroup>
                            {vehicles?.map((vehicle) => (
                              <CommandItem
                                key={vehicle.id}
                                value={`${vehicle.plateNo} ${vehicle.model}`}
                                onSelect={() => {
                                  setFormData({ ...formData, vehicleId: vehicle.id.toString() });
                                  setVehicleOpen(false);
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    formData.vehicleId === vehicle.id.toString() ? "opacity-100" : "opacity-0"
                                  )}
                                />
                                {vehicle.plateNo} - {vehicle.model}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="space-y-2">
                  <Label>Driver *</Label>
                  <Select value={formData.driverId} onValueChange={(value) => setFormData({ ...formData, driverId: value })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select driver" />
                    </SelectTrigger>
                    <SelectContent>
                      {drivers?.map((driver) => (
                        <SelectItem key={driver.id} value={driver.id.toString()}>
                          {driver.fullName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Quantity (Liters) *</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={formData.quantityLiters}
                    onChange={(e) => setFormData({ ...formData, quantityLiters: e.target.value })}
                    placeholder="0.00"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>Total Amount *</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={formData.totalAmount}
                    onChange={(e) => setFormData({ ...formData, totalAmount: e.target.value })}
                    placeholder="0.00"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>Station</Label>
                  <Input
                    value={formData.station}
                    onChange={(e) => setFormData({ ...formData, station: e.target.value })}
                    placeholder="Gas station name"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                  {editingFuel ? "Update" : "Create"}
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
              <TableHead>Date</TableHead>
              <TableHead>Vehicle</TableHead>
              <TableHead>Driver</TableHead>
              <TableHead>Quantity (L)</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Station</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8">Loading...</TableCell>
              </TableRow>
            ) : fuels && fuels.length > 0 ? (
              fuels.map((fuel: any) => {
                const vehicle = vehicles?.find(v => v.id === fuel.vehicleId);
                const driver = drivers?.find(d => d.id === fuel.driverId);
                return (
                  <TableRow key={fuel.id}>
                    <TableCell className="font-medium">
                      {fuel.date ? new Date(fuel.date).toLocaleDateString() : "-"}
                    </TableCell>
                    <TableCell>{vehicle ? `${vehicle.plateNo} - ${vehicle.model}` : fuel.vehicleId}</TableCell>
                    <TableCell>{driver?.fullName || fuel.driverId}</TableCell>
                    <TableCell>{fuel.quantityLiters || "-"}</TableCell>
                    <TableCell>{fuel.totalAmount || "-"}</TableCell>
                    <TableCell>{fuel.station || "-"}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button variant="ghost" size="sm" onClick={() => handleEdit(fuel)}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDelete(fuel.id)}>
                          <Trash2 className="w-4 h-4 text-red-600" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-slate-500">
                  No fuel records found
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

