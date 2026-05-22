import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type PaymentConfig = {
  wave_number: string;
  orange_number: string;
  mtn_number: string;
  moov_number: string;
  orange_ussd: string; // template avec {NUM} et {AMOUNT}
  mtn_ussd: string;
  moov_ussd: string;
};

export const DEFAULT_PAYMENT_CONFIG: PaymentConfig = {
   wave_number: "+2250102627407",
  orange_number: "0787496828",
  mtn_number: "0777645389",
  moov_number: "0102627407",
  orange_ussd: "#144*82*{NUM}*{AMOUNT}#",
  mtn_ussd: "*133*1*1*{NUM}*{AMOUNT}#",
  moov_ussd: "*155*1*{NUM}*{AMOUNT}#",
};

const KEY = "mobile_payment_config";

export async function fetchPaymentConfig(): Promise<PaymentConfig> {
  const { data } = await supabase
    .from("site_settings")
    .select("value")
    .eq("key", KEY)
    .maybeSingle();
  if (!data?.value) return DEFAULT_PAYMENT_CONFIG;
  try {
    return { ...DEFAULT_PAYMENT_CONFIG, ...JSON.parse(data.value) };
  } catch {
    return DEFAULT_PAYMENT_CONFIG;
  }
}

export async function savePaymentConfig(cfg: PaymentConfig): Promise<void> {
  const value = JSON.stringify(cfg);
  const { data: existing } = await supabase
    .from("site_settings").select("id").eq("key", KEY).maybeSingle();
  if (existing) {
    const { error } = await supabase.from("site_settings").update({ value }).eq("key", KEY);
    if (error) throw error;
  } else {
    const { error } = await supabase.from("site_settings").insert({ key: KEY, value });
    if (error) throw error;
  }
}

export function usePaymentConfig() {
  return useQuery({
    queryKey: ["mobile_payment_config"],
    queryFn: fetchPaymentConfig,
    staleTime: 5 * 60_000,
  });
}

export function buildPayLink(
  method: string,
  amountRaw: string,
  cfg: PaymentConfig = DEFAULT_PAYMENT_CONFIG,
): { url: string; readable: string } | null {
  const amount = (amountRaw || "").replace(/\D/g, "");
  const fill = (tpl: string, num: string) =>
    tpl.replace(/\{NUM\}/g, num).replace(/\{AMOUNT\}/g, amount || "0");
  switch (method) {
    case "wave": {
      const url = amount
        ? `https://pay.wave.com/?phone=${cfg.wave_number}&amount=${amount}`
        : `https://pay.wave.com/?phone=${cfg.wave_number}`;
      return { url, readable: url };
    }
    case "orange": {
      const code = amount ? fill(cfg.orange_ussd, cfg.orange_number) : "#144#";
      return { url: `tel:${encodeURIComponent(code)}`, readable: code };
    }
    case "mtn": {
      const code = amount ? fill(cfg.mtn_ussd, cfg.mtn_number) : "*133#";
      return { url: `tel:${encodeURIComponent(code)}`, readable: code };
    }
    case "moov": {
      const code = amount ? fill(cfg.moov_ussd, cfg.moov_number) : "*155#";
      return { url: `tel:${encodeURIComponent(code)}`, readable: code };
    }
    default:
      return null;
  }
}
