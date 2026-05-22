import { useMemo, useState } from "react";
import { MapPin, ChevronDown, Truck, X, Check } from "lucide-react";
import { useCartDeliveryZone } from "@/hooks/useCartDeliveryZone";
import { formatPrice } from "@/hooks/useProducts";
import { type ColisType, colisTypeLabel } from "@/utils/deliveryFees";

interface Props {
  colisType: ColisType;
}

/**
 * Cart-only delivery zone picker.
 * Persists the choice in localStorage so the checkout can prefill it.
 */
const CartDeliveryZoneSelector = ({ colisType }: Props) => {
  const { zone, setZone, matchedFee, communes, getQuartiersByCommune } = useCartDeliveryZone();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"commune" | "quartier">("commune");
  const [pendingCommune, setPendingCommune] = useState<string>(zone?.commune || "");

  const feeTier = colisType === "petit" ? "petit" : "gros";
  const fee = matchedFee ? matchedFee[feeTier] : null;

  const quartiers = useMemo(
    () => (pendingCommune ? getQuartiersByCommune(pendingCommune) : []),
    [pendingCommune, getQuartiersByCommune]
  );

  const handleOpen = () => {
    setPendingCommune(zone?.commune || "");
    setStep(zone?.commune ? "quartier" : "commune");
    setOpen(true);
  };

  const handlePickCommune = (c: string) => {
    setPendingCommune(c);
    setStep("quartier");
  };

  const handlePickQuartier = (q: string) => {
    setZone({ commune: pendingCommune, quartier: q });
    setOpen(false);
  };

  return (
    <>
      {/* Trigger card */}
      <button
        onClick={handleOpen}
        className="w-full flex items-center gap-3 text-left bg-[#f8f9fa] hover:bg-[#f2f2f7] active:bg-[#e9ecef] rounded-xl px-3 py-2.5 transition-colors"
      >
        <div className="w-9 h-9 rounded-full bg-[#4a7fa5]/10 flex items-center justify-center shrink-0">
          <MapPin size={18} className="text-[#4a7fa5]" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[12px] text-[#8e8e93] leading-tight">Zone de livraison</p>
          {zone ? (
            <p className="text-[14px] font-semibold text-[#1c1c1e] truncate">
              {zone.quartier}
              <span className="text-[#8e8e93] font-normal"> · {zone.commune}</span>
            </p>
          ) : (
            <p className="text-[14px] font-medium text-[#4a7fa5]">Choisir ma zone</p>
          )}
        </div>
        <ChevronDown size={18} className="text-[#8e8e93] shrink-0" />
      </button>

      {/* Estimated delivery row */}
      {fee !== null && (
        <div className="mt-2 flex items-center gap-2 text-[12px] text-[#8e8e93] px-1">
          <Truck size={14} className="text-[#4a7fa5]" />
          <span>
            Frais estimés ({colisTypeLabel(colisType).toLowerCase()}) :{" "}
            <span className="font-semibold text-[#1c1c1e] tabular-nums">{formatPrice(fee)}</span>
          </span>
        </div>
      )}

      {/* Modal sheet */}
      {open && (
        <>
          <div
            className="fixed inset-0 z-[95] bg-black/40 animate-in fade-in duration-200"
            onClick={() => setOpen(false)}
          />
          <div className="fixed inset-x-0 bottom-0 z-[100] bg-white rounded-t-[20px] shadow-2xl animate-in slide-in-from-bottom duration-300 flex flex-col max-h-[85vh]">
            {/* drag handle */}
            <div className="flex justify-center pt-3 pb-1 shrink-0">
              <div className="w-10 h-1 rounded-full bg-[#e5e5ea]" />
            </div>
            {/* header */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-[#f0f0f0] shrink-0">
              <div className="flex items-center gap-2">
                {step === "quartier" && pendingCommune && (
                  <button
                    onClick={() => setStep("commune")}
                    className="text-[13px] font-medium text-[#4a7fa5]"
                  >
                    ← Communes
                  </button>
                )}
                <h3 className="text-[16px] font-bold text-[#1c1c1e]">
                  {step === "commune" ? "Choisir une commune" : pendingCommune}
                </h3>
              </div>
              <button onClick={() => setOpen(false)} className="text-[#8e8e93]">
                <X size={20} />
              </button>
            </div>

            {/* list */}
            <div className="flex-1 overflow-y-auto">
              {step === "commune" &&
                communes.map((c) => (
                  <button
                    key={c}
                    onClick={() => handlePickCommune(c)}
                    className="w-full flex items-center justify-between px-5 py-3 text-left border-b border-[#f5f5f7] last:border-b-0 hover:bg-[#f8f9fa]"
                  >
                    <span className="text-[15px] text-[#1c1c1e]">{c}</span>
                    {zone?.commune === c && <Check size={16} className="text-[#4a7fa5]" />}
                  </button>
                ))}

              {step === "quartier" &&
                quartiers.map((q) => {
                  const qFee = q[feeTier];
                  const isSelected = zone?.commune === q.commune && zone?.quartier === q.quartier;
                  return (
                    <button
                      key={q.quartier}
                      onClick={() => handlePickQuartier(q.quartier)}
                      className="w-full flex items-center justify-between gap-3 px-5 py-3 text-left border-b border-[#f5f5f7] last:border-b-0 hover:bg-[#f8f9fa]"
                    >
                      <span className="text-[15px] text-[#1c1c1e] flex-1 min-w-0 truncate">
                        {q.quartier}
                      </span>
                      <span className="text-[13px] font-semibold text-[#4a7fa5] tabular-nums shrink-0">
                        {formatPrice(qFee)}
                      </span>
                      {isSelected && <Check size={16} className="text-[#4a7fa5] shrink-0" />}
                    </button>
                  );
                })}
            </div>

            {zone && (
              <div className="border-t border-[#f0f0f0] px-5 py-3 shrink-0">
                <button
                  onClick={() => {
                    setZone(null);
                    setOpen(false);
                  }}
                  className="w-full text-center text-[13px] font-medium text-[#ff3b30] py-2"
                >
                  Effacer ma zone
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </>
  );
};

export default CartDeliveryZoneSelector;