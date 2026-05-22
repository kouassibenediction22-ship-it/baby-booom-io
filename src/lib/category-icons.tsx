import { Baby, Utensils, Bath, Droplets, Moon, Car, Shirt, Puzzle, Home, ShieldCheck, Heart } from "lucide-react";
import type { ReactNode } from "react";

const iconMap: Record<string, (size: number) => ReactNode> = {
  "🍼": (s) => <Utensils size={s} />,
  "🛁": (s) => <Bath size={s} />,
  "🧴": (s) => <Droplets size={s} />,
  "🌙": (s) => <Moon size={s} />,
  "🚗": (s) => <Car size={s} />,
  "👕": (s) => <Shirt size={s} />,
  "🧸": (s) => <Puzzle size={s} />,
  "🏠": (s) => <Home size={s} />,
  "🔒": (s) => <ShieldCheck size={s} />,
  "🤰": (s) => <Heart size={s} />,
  "👶": (s) => <Baby size={s} />,
};

export const getCategoryIcon = (emoji: string | null | undefined, size = 20): ReactNode => {
  if (!emoji) return <Baby size={size} />;
  const fn = iconMap[emoji];
  return fn ? fn(size) : <Baby size={size} />;
};
