import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice } from "@/hooks/useProducts";
import { toast } from "sonner";
import { useState } from "react";
import { Package, Plus, Loader2, Save, X } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface NewLocationForm {
  zone_name: string;
  city: string;
  small_parcel_fee: number;
  large_parcel_fee: number;
  very_large_parcel_fee: number;
}

interface DeliveryFeeAdminRow extends NewLocationForm {
  id: string;
  commune?: string | null;
}

const emptyLocation: NewLocationForm = { zone_name: "", city: "Abidjan", small_parcel_fee: 1500, large_parcel_fee: 2000, very_large_parcel_fee: 2500 };

const AdminDeliveryFees = () => {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<string | null>(null);
  const [smallFee, setSmallFee] = useState(0);
  const [largeFee, setLargeFee] = useState(0);
  const [veryLargeFee, setVeryLargeFee] = useState(0);
  const [addOpen, setAddOpen] = useState(false);
  const [newLoc, setNewLoc] = useState<NewLocationForm>(emptyLocation);

  const { data: fees, isLoading } = useQuery({
    queryKey: ["admin-delivery-fees"],
    queryFn: async () => {
      const { data, error } = await (supabase.from("delivery_fees" as any) as any)
        .select("*")
        .eq("show_in_admin", true)
        .order("city")
        .order("commune")
        .order("zone_name");
      if (error) throw error;
      return (data ?? []) as DeliveryFeeAdminRow[];
    },
  });

  const updateFee = useMutation({
    mutationFn: async ({ id, small_parcel_fee, large_parcel_fee, very_large_parcel_fee }: { id: string; small_parcel_fee: number; large_parcel_fee: number; very_large_parcel_fee: number }) => {
      const { error } = await (supabase.from("delivery_fees" as any) as any)
        .update({ small_parcel_fee, large_parcel_fee, very_large_parcel_fee })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-delivery-fees"] });
      setEditing(null);
      toast.success("Frais mis à jour");
    },
  });

  const createLocation = useMutation({
    mutationFn: async (loc: NewLocationForm) => {
      const { error } = await (supabase.from("delivery_fees" as any) as any).insert({
        zone_name: loc.zone_name,
        city: loc.city,
        small_parcel_fee: loc.small_parcel_fee,
        large_parcel_fee: loc.large_parcel_fee,
        very_large_parcel_fee: loc.very_large_parcel_fee,
        commune: loc.zone_name,
        administrative_region: loc.city,
        location_type: "quartier",
        search_terms: `${loc.zone_name} ${loc.city}`.toLowerCase(),
        show_in_admin: true,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-delivery-fees"] });
      setAddOpen(false);
      setNewLoc(emptyLocation);
      toast.success("Lieu de livraison ajouté");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteFee = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("delivery_fees").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-delivery-fees"] });
      toast.success("Lieu supprimé");
    },
    onError: (e: any) => toast.error(e.message),
  });

  if (isLoading) return <p className="text-center py-8 text-muted-foreground text-[15px]">Chargement...</p>;

  const grouped = fees?.reduce((acc, fee) => {
    if (!acc[fee.city]) acc[fee.city] = [];
    acc[fee.city].push(fee);
    return acc;
  }, {} as Record<string, DeliveryFeeAdminRow[]>);

  return (
    <div className="space-y-5">
      <h2 className="text-[20px] font-bold text-foreground">Frais de livraison</h2>

      {/* Add button card */}
      <div className="bg-white rounded-2xl border border-border shadow-sm overflow-hidden">
        <button
          onClick={() => { setNewLoc(emptyLocation); setAddOpen(true); }}
          className="w-full flex items-center gap-4 py-5 px-5"
        >
          <div className="w-[80px] h-[60px] rounded-xl bg-muted/50 flex items-center justify-center shrink-0">
            <Plus size={28} className="text-muted-foreground" />
          </div>
          <span className="text-[16px] font-medium text-foreground">Ajouter un lieu de livraison</span>
        </button>
      </div>

      {Object.entries(grouped || {}).map(([city, cityFees]) => (
        <div key={city} className="space-y-2">
          <h3 className="text-[14px] font-bold text-muted-foreground uppercase tracking-wider px-1">{city}</h3>
          <div className="bg-white rounded-2xl border border-border shadow-sm overflow-hidden divide-y divide-border">
            {cityFees?.map((fee) => (
              <div key={fee.id} className="px-5 py-4">
                <div className="flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-[16px] text-foreground leading-tight truncate">{fee.zone_name}</p>
                    {editing === fee.id ? (
                      <div className="mt-3 space-y-3">
                        <div className="bg-muted/30 rounded-xl p-3">
                          <label className="text-[14px] text-muted-foreground block mb-1.5">Petit colis</label>
                          <input
                            type="number"
                            value={smallFee}
                            onChange={(e) => setSmallFee(Number(e.target.value))}
                            className="w-full bg-white border border-border rounded-xl px-4 py-3 text-[15px] text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
                          />
                        </div>
                        <div className="bg-muted/30 rounded-xl p-3">
                          <label className="text-[14px] text-muted-foreground block mb-1.5">Gros colis</label>
                          <input
                            type="number"
                            value={largeFee}
                            onChange={(e) => setLargeFee(Number(e.target.value))}
                            className="w-full bg-white border border-border rounded-xl px-4 py-3 text-[15px] text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
                          />
                        </div>
                        <div className="bg-muted/30 rounded-xl p-3">
                          <label className="text-[14px] text-muted-foreground block mb-1.5">Très gros colis</label>
                          <input
                            type="number"
                            value={veryLargeFee}
                            onChange={(e) => setVeryLargeFee(Number(e.target.value))}
                            className="w-full bg-white border border-border rounded-xl px-4 py-3 text-[15px] text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
                          />
                        </div>
                        <div className="flex gap-2 justify-end pt-1">
                          <button onClick={() => setEditing(null)} className="px-5 py-2.5 text-[15px] text-muted-foreground rounded-xl">Annuler</button>
                          <button
                            onClick={() => updateFee.mutate({ id: fee.id, small_parcel_fee: smallFee, large_parcel_fee: largeFee, very_large_parcel_fee: veryLargeFee })}
                            className="bg-primary text-primary-foreground rounded-xl px-5 py-2.5 text-[15px] font-bold"
                          >
                            Enregistrer
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex gap-4 mt-1 text-[14px] text-muted-foreground">
                        <span className="flex items-center gap-1"><Package size={14} /> Petit: {formatPrice(fee.small_parcel_fee)}</span>
                        <span className="flex items-center gap-1"><Package size={14} /> Gros: {formatPrice(fee.large_parcel_fee)}</span>
                        <span className="flex items-center gap-1"><Package size={14} /> Très gros: {formatPrice(fee.very_large_parcel_fee)}</span>
                      </div>
                    )}
                  </div>

                  {editing !== fee.id && (
                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        onClick={() => {
                          setEditing(fee.id);
                          setSmallFee(fee.small_parcel_fee);
                          setLargeFee(fee.large_parcel_fee);
                          setVeryLargeFee(fee.very_large_parcel_fee);
                        }}
                        className="text-primary text-[14px] font-medium"
                      >
                        Modifier
                      </button>
                      <button
                        onClick={() => confirm("Supprimer ce lieu ?") && deleteFee.mutate(fee.id)}
                        className="text-destructive text-[14px] font-medium"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* Add location dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle className="text-[18px]">Ajouter un lieu de livraison</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="bg-muted/20 rounded-xl p-3">
              <Label className="text-[15px]">Nom du lieu / quartier *</Label>
              <Input className="mt-1.5 text-[15px] rounded-xl py-3" value={newLoc.zone_name} onChange={e => setNewLoc(f => ({ ...f, zone_name: e.target.value }))} placeholder="Ex: Cocody Angré" />
            </div>
            <div className="bg-muted/20 rounded-xl p-3">
              <Label className="text-[15px]">Ville</Label>
              <Input className="mt-1.5 text-[15px] rounded-xl py-3" value={newLoc.city} onChange={e => setNewLoc(f => ({ ...f, city: e.target.value }))} placeholder="Abidjan" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-muted/20 rounded-xl p-3">
                <Label className="text-[14px]">Prix petit colis (FCFA)</Label>
                <Input className="mt-1.5 text-[15px] rounded-xl py-3" type="number" value={newLoc.small_parcel_fee} onChange={e => setNewLoc(f => ({ ...f, small_parcel_fee: Number(e.target.value) }))} />
              </div>
              <div className="bg-muted/20 rounded-xl p-3">
                <Label className="text-[14px]">Prix gros colis (FCFA)</Label>
                <Input className="mt-1.5 text-[15px] rounded-xl py-3" type="number" value={newLoc.large_parcel_fee} onChange={e => setNewLoc(f => ({ ...f, large_parcel_fee: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" className="text-[15px] rounded-xl" onClick={() => setAddOpen(false)}>Annuler</Button>
              <Button className="text-[15px] rounded-xl" onClick={() => createLocation.mutate(newLoc)} disabled={createLocation.isPending || !newLoc.zone_name.trim()}>
                {createLocation.isPending ? <Loader2 size={14} className="animate-spin mr-1" /> : <Save size={14} className="mr-1" />}
                Créer
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminDeliveryFees;
