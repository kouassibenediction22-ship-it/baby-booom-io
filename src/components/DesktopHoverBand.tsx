import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useFavoriteIds } from "@/hooks/useFavoriteIds";
import { FacebookIcon } from "@/lib/social-icons";
import GoogleAuthButton from "@/components/GoogleAuthButton";
import {
  ChevronRight,
  X,
  Package,
  Heart,
  User,
  Truck,
  MapPin,
  Bus,
  Gift,
  Settings,
  Bell,
  Share2,
  Sparkles,
  Shield,
  RotateCcw,
  Phone,
  Mail,
  Globe,
  Clock,
  Tag,
  Copy,
  Check,
  ChevronDown,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useState } from "react";
import { getSubcategoryImage } from "@/lib/subcategory-images";

/**
 * Bande déroulante affichée sous la 2ᵉ ligne du header desktop.
 * S'attache visuellement à la bordure inférieure du header.
 *
 * Variantes :
 * - "category"  : titre catégorie + slider horizontal de cartes sous-catégories
 * - "trousseau" : titre "Trousseaux complets" + slider des bundle-categories
 * - "delivery"  : 3 cartes options de livraison
 * - "account"   : tabs internes Mes commandes / Mes favoris / Mes infos
 */

interface SubItem {
  id: string;
  name: string;
  slug: string;
  emoji?: string | null;
  image_url?: string | null;
}

type Props =
  | {
      kind: "category";
      categoryName: string;
      categorySlug: string;
      categoryEmoji?: string | null;
      categoryImage?: string | null;
      subcategories: SubItem[];
      onClose: () => void;
      onMouseEnter?: () => void;
      onMouseLeave?: () => void;
    }
  | {
      kind: "trousseau";
      bundleCategories: { id: string; name: string; slug: string; image_url?: string | null }[];
      onClose: () => void;
      onMouseEnter?: () => void;
      onMouseLeave?: () => void;
    }
  | {
      kind: "delivery";
      onClose: () => void;
      onMouseEnter?: () => void;
      onMouseLeave?: () => void;
      anchor?: "center" | "right";
    }
  | {
      kind: "account";
      onClose: () => void;
      onMouseEnter?: () => void;
      onMouseLeave?: () => void;
      anchor?: "center" | "right";
    }
  | {
      kind: "favoris";
      onClose: () => void;
      onMouseEnter?: () => void;
      onMouseLeave?: () => void;
      anchor?: "center" | "right";
    };

/**
 * Carte sous-catégorie style "fichier 3" :
 * grande image photographique + libellé en bas dans un bandeau blanc.
 */
const SubCard = ({
  label,
  slug,
  image,
  onClick,
}: {
  label: string;
  slug: string;
  image?: string | null;
  onClick: () => void;
}) => {
  const img = getSubcategoryImage(slug, image);
  return (
    <button
      onClick={onClick}
      className="group shrink-0 w-[260px] rounded-2xl overflow-hidden bg-white border border-border shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 text-left"
    >
      <div className="w-full h-[150px] overflow-hidden bg-secondary">
        <img
          src={img}
          alt={label}
          loading="lazy"
          width={512}
          height={512}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
        />
      </div>
      <div className="px-4 py-3">
        <span className="text-[15px] font-semibold text-foreground leading-tight group-hover:text-primary transition-colors">
          {label}
        </span>
      </div>
    </button>
  );
};

const DesktopHoverBand = (props: Props) => {
  const navigate = useNavigate();

  // Petits dropdowns flottants (pas de bandeau horizontal en arrière-plan).
  const isFloatingDropdown =
    props.kind === "account" ||
    props.kind === "favoris" ||
    props.kind === "delivery";

  if (isFloatingDropdown) {
    // Largeur adaptée à chaque dropdown
    const widthClass =
      props.kind === "delivery" ? "w-[420px]" : "w-[340px]";
    const anchor = (props as any).anchor ?? "center";
    // Positionnement par rapport au bouton parent (qui doit être `relative`).
    // `pt-2` sert de pont de hover entre le bouton et la carte pour éviter
    // que le dropdown ne se ferme quand la souris descend.
    const positionClass =
      anchor === "right"
        ? "right-0"
        : "left-1/2 -translate-x-1/2";
    // Position de la flèche (triangle) qui pointe vers l'onglet correspondant.
    const arrowPositionClass =
      anchor === "right" ? "right-6" : "left-1/2 -translate-x-1/2";
    return (
      <div
        className={`hidden lg:block absolute top-full ${positionClass} pt-2 z-dropdown animate-in fade-in slide-in-from-top-1 duration-150`}
        onMouseEnter={props.onMouseEnter}
        onMouseLeave={props.onMouseLeave}
      >
        {/* Flèche pointant vers l'onglet */}
        <div
          className={`absolute top-[2px] ${arrowPositionClass} w-3 h-3 rotate-45 bg-white border-l border-t border-border shadow-[-1px_-1px_2px_rgba(0,0,0,0.04)]`}
          aria-hidden
        />
        <div
          className={`relative ${widthClass} max-h-[80vh] overflow-y-auto rounded-2xl bg-white border border-border shadow-[0_12px_32px_rgba(0,0,0,0.14)]`}
        >
          {props.kind === "delivery" && (
            <div className="px-4 pt-4 pb-3">
              <DeliveryPanel onClose={props.onClose} />
            </div>
          )}
          {props.kind === "account" && <AccountPanel onClose={props.onClose} />}
          {props.kind === "favoris" && <FavorisPanel onClose={props.onClose} />}
        </div>
      </div>
    );
  }

  return (
    <div
      className="hidden lg:block bg-white border-b border-border shadow-md animate-in fade-in slide-in-from-top-1 duration-150 lg:ml-[25%]"
      onMouseEnter={props.onMouseEnter}
      onMouseLeave={props.onMouseLeave}
    >
      <div className="relative px-6 py-4">
        {/* Bouton fermeture */}
        <button
          onClick={props.onClose}
          className="absolute top-3 right-3 p-1.5 rounded-full hover:bg-secondary text-muted-foreground"
          aria-label="Fermer"
        >
          <X size={16} />
        </button>

        {/* ── Variante CATEGORY ── */}
        {props.kind === "category" && (
          <>
            <h3 className="text-[18px] font-extrabold text-foreground mb-3 pr-10">
              {props.categoryName}
            </h3>
            <div className="flex items-stretch gap-4 overflow-x-auto scrollbar-hide pb-2 -mx-1 px-1">
              {props.subcategories.map((sc) => (
                <SubCard
                  key={sc.id}
                  label={sc.name}
                  slug={sc.slug}
                  image={sc.image_url}
                  onClick={() => {
                    navigate(
                      `/categories?cat=${props.categorySlug}&sub=${sc.slug}`
                    );
                    props.onClose();
                  }}
                />
              ))}
            </div>
          </>
        )}

        {/* ── Variante TROUSSEAU ── */}
        {props.kind === "trousseau" && (
          <>
            <h3 className="text-[18px] font-extrabold text-foreground mb-3 pr-10">
              Trousseau
            </h3>
            <div className="flex items-stretch gap-4 overflow-x-auto scrollbar-hide pb-2 -mx-1 px-1">
              {props.bundleCategories.map((bc) => (
                <SubCard
                  key={bc.id}
                  label={bc.name}
                  slug={bc.slug}
                  image={bc.image_url}
                  onClick={() => {
                    navigate(`/trousseau?cat=${bc.slug}`);
                    props.onClose();
                  }}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────────────────────────────
 * FavorisPanel — dropdown vertical simple façon "Document"
 * (en-tête + liste d'items avec icône à gauche)
 * ───────────────────────────────────────────────────────────────── */
const FavorisPanel = ({ onClose }: { onClose: () => void }) => {
  const navigate = useNavigate();
  const { favoritesCount } = useFavoriteIds();
  const items: { icon: LucideIcon; label: string; to: string }[] = [
    { icon: Heart, label: "Vos produits enregistrés", to: "/favoris" },
    { icon: Bell, label: "Alertes promo & restock", to: "/favoris" },
    { icon: Share2, label: "Partagez votre liste", to: "/favoris" },
  ];
  return (
    <div className="overflow-hidden">
      <div className="px-5 pt-4 pb-3 border-b border-border flex items-center justify-between">
        <h3 className="text-[15px] font-bold text-foreground">Mes favoris</h3>
        {favoritesCount > 0 && (
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-accent-gold text-accent-gold-foreground">
            {favoritesCount}
          </span>
        )}
      </div>
      <ul className="py-1.5">
        {items.map((it, i) => {
          const Icon = it.icon;
          return (
            <li key={i}>
              <button
                onClick={() => {
                  navigate(it.to);
                  onClose();
                }}
                className="w-full flex items-center gap-3 px-5 py-2.5 text-left hover:bg-[#f7f7f7] transition-colors"
              >
                <Icon size={18} className="text-foreground/70 shrink-0" strokeWidth={1.8} />
                <span className="flex-1 text-[14px] text-foreground">{it.label}</span>
                <ChevronRight size={15} className="text-muted-foreground shrink-0" />
              </button>
            </li>
          );
        })}
      </ul>
      <div className="border-t border-border px-5 py-3">
        <button
          onClick={() => {
            navigate("/favoris");
            onClose();
          }}
          className="w-full rounded-full bg-[#1a1a2e] text-white text-[13px] font-semibold py-2.5 hover:bg-black transition-colors"
        >
          Voir mes favoris
        </button>
      </div>
    </div>
  );
};

/**
 * Carte verticale centrée façon "modal Meta" :
 * illustration ronde en haut, titre centré, description, liste à puces avec
 * icônes, mention basse et bouton CTA principal en bas à droite + lien Annuler.
 */
const VerticalCard = ({
  heroIcon: HeroIcon,
  title,
  description,
  bullets,
  footerNote,
  ctaLabel,
  ctaTo,
  onClose,
  navigate,
}: {
  heroIcon: LucideIcon;
  title: string;
  description: string;
  bullets: { icon: LucideIcon; label: string; to: string }[];
  footerNote: string;
  ctaLabel: string;
  ctaTo: string;
  onClose: () => void;
  navigate: ReturnType<typeof useNavigate>;
}) => {
  return (
    <div className="flex justify-center py-6">
      <div className="w-full max-w-[460px] rounded-2xl bg-white border border-border shadow-[0_8px_24px_rgba(0,0,0,0.08)] px-8 pt-7 pb-6">
        {/* Hero icon */}
        <div className="flex justify-center mb-5">
          <div className="relative w-[72px] h-[72px] rounded-2xl bg-[#E8F5E9] flex items-center justify-center">
            <HeroIcon size={34} className="text-[#1E3A5F]" strokeWidth={1.6} />
            <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#25D366] flex items-center justify-center border-2 border-white">
              <Sparkles size={14} className="text-white" />
            </div>
          </div>
        </div>

        {/* Title */}
        <h3 className="text-center text-[17px] font-extrabold text-foreground leading-snug mb-3 px-2">
          {title}
        </h3>

        {/* Description */}
        <p className="text-center text-[13.5px] text-foreground/70 leading-relaxed mb-5 px-1">
          {description}
        </p>

        {/* Bullet list */}
        <ul className="space-y-3 mb-5">
          {bullets.map((b, i) => {
            const Icon = b.icon;
            return (
              <li key={i}>
                <button
                  onClick={() => {
                    navigate(b.to);
                    onClose();
                  }}
                  className="w-full flex items-center gap-3 text-left rounded-lg px-2 py-1.5 hover:bg-secondary transition-colors"
                >
                  <span className="w-7 h-7 rounded-md bg-secondary flex items-center justify-center shrink-0">
                    <Icon size={15} className="text-foreground/70" strokeWidth={1.8} />
                  </span>
                  <span className="text-[14px] text-foreground">{b.label}</span>
                </button>
              </li>
            );
          })}
        </ul>

        {/* Footer note */}
        <p className="text-[12px] text-muted-foreground leading-snug mb-5">
          {footerNote}
        </p>

        {/* Actions */}
        <div className="flex items-center justify-end gap-4">
          <button
            onClick={onClose}
            className="text-[14px] font-semibold text-[#1E7A3C] hover:underline"
          >
            Annuler
          </button>
          <button
            onClick={() => {
              navigate(ctaTo);
              onClose();
            }}
            className="px-5 py-2.5 rounded-full bg-[#1E2A4A] text-white text-[14px] font-semibold hover:bg-[#162038] transition-colors"
          >
            {ctaLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────────────────────────────
 * DeliveryPanel — full Options de livraison dropdown
 * Reassurance bar (3 cols) + 5-item independent accordion
 * Items 3, 4, 5 share a "Numéros de dépôt" card
 * ───────────────────────────────────────────────────────────────── */

const DEPOT_NUMBERS: { id: string; name: string; number: string; color: string }[] = [
  { id: "orange", name: "Orange Money", number: "0787496828", color: "#FF6600" },
  { id: "wave", name: "Wave", number: "+2250102627407", color: "#00B0FF" },
  { id: "mtn", name: "MTN Money", number: "0777645389", color: "#FFCB05" },
  { id: "moov", name: "Moov Money", number: "0102627407", color: "#0066CC" },
];

const COMMUNE_FEES: { name: string; small: number; large: number }[] = [
  { name: "Abobo", small: 1500, large: 2500 },
  { name: "Adjamé", small: 1000, large: 2000 },
  { name: "Attécoubé", small: 1000, large: 2000 },
  { name: "Bingerville", small: 2500, large: 3500 },
  { name: "Cocody", small: 1500, large: 2500 },
  { name: "Koumassi", small: 1000, large: 2000 },
  { name: "Marcory", small: 1000, large: 2000 },
  { name: "Plateau", small: 1500, large: 2500 },
  { name: "Port-Bouët", small: 2000, large: 3000 },
  { name: "Treichville", small: 1000, large: 2000 },
  { name: "Yopougon", small: 2000, large: 3000 },
  { name: "Songon", small: 2500, large: 4000 },
  { name: "Anyama", small: 2500, large: 3500 },
  { name: "Brofodoumé", small: 2000, large: 3000 },
  { name: "Grand-Bassam", small: 3000, large: 4500 },
  { name: "Bonoua", small: 3500, large: 5000 },
  { name: "Alépé", small: 4000, large: 6000 },
];

const DepotNumbersCard = () => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const handleCopy = async (id: string, num: string) => {
    try {
      await navigator.clipboard.writeText(num);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((c) => (c === id ? null : c)), 2000);
    } catch {
      /* noop */
    }
  };
  return (
    <div className="rounded-xl bg-[#FFFBF0] border border-border p-4 space-y-2.5">
      <h4 className="text-[14px] font-bold text-foreground mb-2">Numéros de dépôt</h4>
      {DEPOT_NUMBERS.map((d) => (
        <div
          key={d.id}
          className="flex items-center gap-3 rounded-lg bg-white border border-border px-3 py-2.5"
        >
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center text-white text-[10px] font-bold shrink-0"
            style={{ backgroundColor: d.color }}
          >
            {d.id.slice(0, 4).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[13px] font-bold text-foreground leading-tight">{d.name}</div>
            <div className="text-[13px] text-foreground/70 tabular-nums">{d.number}</div>
          </div>
          <button
            onClick={() => handleCopy(d.id, d.number)}
            className="p-2 rounded-md hover:bg-secondary text-muted-foreground transition-colors shrink-0"
            aria-label={`Copier ${d.name}`}
          >
            {copiedId === d.id ? (
              <span className="flex items-center gap-1 text-[11px] text-[#1E7A3C] font-semibold">
                <Check size={14} /> Copié !
              </span>
            ) : (
              <Copy size={16} />
            )}
          </button>
        </div>
      ))}
    </div>
  );
};

const InfoCard = ({
  title,
  children,
}: {
  title?: string;
  children: React.ReactNode;
}) => (
  <div className="rounded-xl bg-white border border-border p-4">
    {title && <h4 className="text-[14px] font-bold text-foreground mb-2">{title}</h4>}
    <div className="text-[13px] text-foreground/80 leading-relaxed space-y-1.5">{children}</div>
  </div>
);

const CommuneFeesDropdown = () => {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-2 rounded-full bg-accent-gold text-accent-gold-foreground px-4 py-2.5 text-[13px] font-bold hover:brightness-95 transition-all"
      >
        <span>Voir les tarifs de livraison par communes</span>
        <ChevronDown
          size={16}
          className={`transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div className="mt-2 rounded-xl bg-white border border-border overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150">
          <div className="grid grid-cols-[1fr_auto_auto] text-[12px] font-bold text-muted-foreground uppercase bg-secondary/60 px-3 py-2 gap-3">
            <span>Commune</span>
            <span className="text-right">Petit colis</span>
            <span className="text-right">Gros colis</span>
          </div>
          <ul className="max-h-[280px] overflow-y-auto divide-y divide-border">
            {COMMUNE_FEES.map((c) => (
              <li
                key={c.name}
                className="grid grid-cols-[1fr_auto_auto] gap-3 px-3 py-2 text-[13px] hover:bg-secondary/50"
              >
                <span className="text-foreground">{c.name}</span>
                <span className="text-right text-foreground/80 tabular-nums">
                  {c.small.toLocaleString("fr-FR")} F
                </span>
                <span className="text-right text-foreground/80 tabular-nums">
                  {c.large.toLocaleString("fr-FR")} F
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

interface AccordionItem {
  id: string;
  emoji: string;
  title: string;
  body: React.ReactNode;
}

const DeliveryPanel = ({ onClose }: { onClose: () => void }) => {
  // Un seul item ouvert à la fois (comportement voir plus / voir moins).
  const [openId, setOpenId] = useState<string | null>(null);
  const toggle = (id: string) =>
    setOpenId((curr) => (curr === id ? null : id));

  const items: AccordionItem[] = [
    {
      id: "recup",
      emoji: "🏪",
      title: "Récupération",
      body: (
        <div className="space-y-3">
          <InfoCard title="Comment ça marche ?">
            Réservez en ligne, puis venez retirer votre commande directement à
            notre point de vente après confirmation par WhatsApp.
          </InfoCard>
          <InfoCard title="Notre localisation">
            <div className="flex items-start gap-2">
              <MapPin size={18} className="text-primary shrink-0 mt-0.5" />
              <div>
                Koumassi, carrefour Marie Dominique
                <br />
                <span className="text-foreground/70">+225 0777645389</span>
              </div>
            </div>
            <div className="mt-2 rounded-lg overflow-hidden border border-border">
              <iframe
                title="Carte Baby Booom"
                src="https://www.google.com/maps?q=Koumassi+Marie+Dominique+Abidjan&output=embed"
                width="100%"
                height="150"
                loading="lazy"
                style={{ border: 0 }}
              />
            </div>
          </InfoCard>
          <InfoCard title="Horaires">
            <div className="flex items-center gap-2"><Clock size={16} className="text-primary" /> Lundi : 08h – 17h</div>
            <div>Mardi à dimanche : 09h – 18h</div>
          </InfoCard>
          <InfoCard title="Coordonnées">
            <div className="flex items-center gap-2"><Mail size={16} className="text-primary" /> babybooomcommunity@gmail.com</div>
            <div className="flex items-center gap-2"><Phone size={16} className="text-primary" /> +225 0787496828</div>
            <div className="flex items-center gap-2"><Globe size={16} className="text-primary" /> babybooom.io</div>
          </InfoCard>
          <InfoCard title="Conditions">
            Présentez votre numéro de commande et une pièce d'identité au
            moment du retrait.
          </InfoCard>
        </div>
      ),
    },
    {
      id: "24h",
      emoji: "🚚",
      title: "Livraison en 24h",
      body: (
        <div className="space-y-3">
          <InfoCard title="Délais de livraison">
            Commande passée avant 15h : livrée le jour même.
            <br />
            Après 15h : livrée le lendemain.
            <br />
            Zones : Abidjan, Bingerville et Grand-Bassam.
          </InfoCard>
          <InfoCard title="Paiement à la livraison">
            Réglez votre commande en espèces ou via mobile money au moment de
            la réception.
          </InfoCard>
          <InfoCard title="Frais selon taille du colis">
            Tarif basé sur la commune et le volume du colis.
            <br />
            <strong className="text-foreground">Livraison gratuite dès 50 000 FCFA</strong> pour
            les membres inscrits.
          </InfoCard>
          <CommuneFeesDropdown />
        </div>
      ),
    },
    {
      id: "interieur",
      emoji: "📦",
      title: "Expédition à l'intérieur",
      body: (
        <div className="space-y-3">
          <InfoCard title="Comment ça marche ?">
            <ol className="list-decimal pl-5 space-y-1">
              <li>Paiement en avance via mobile money</li>
              <li>Confirmation de l'adresse de la gare</li>
              <li>Emballage soigné de votre commande</li>
              <li>Dépôt à la gare (UTB, STC ou autre)</li>
              <li>Frais d'expédition réglés en mobile money</li>
              <li>Envoi des références par WhatsApp</li>
              <li>Récupération sur place avec une pièce d'identité</li>
            </ol>
          </InfoCard>
          <InfoCard title="Frais">
            Le coût du transport jusqu'à la gare dépend de la commune de
            départ.
          </InfoCard>
          <DepotNumbersCard />
        </div>
      ),
    },
    {
      id: "reserver",
      emoji: "🏷️",
      title: "Réserver une commande",
      body: (
        <div className="space-y-3">
          <InfoCard title="Comment ça marche ?">
            <ol className="list-decimal pl-5 space-y-1">
              <li>Versez un acompte pour valider votre réservation</li>
              <li>Nous conservons votre commande à votre nom</li>
              <li>Réglez le solde au moment de la récupération</li>
            </ol>
          </InfoCard>
          <DepotNumbersCard />
        </div>
      ),
    },
    {
      id: "gratuite",
      emoji: "🎁",
      title: "Livraison gratuite membres",
      body: (
        <div className="space-y-3">
          <InfoCard title="Avantage membre">
            Réservée aux membres inscrits sur babybooom.io.
            <br />
            Livraison <strong>offerte dès 50 000 FCFA</strong> sur Abidjan,
            Grand-Bassam et Bingerville.
            <br />
            Valable toute l'année, sans condition de date.
          </InfoCard>
          <DepotNumbersCard />
        </div>
      ),
    },
  ];

  return (
    <div className="py-2">
      {/* Reassurance bar */}
      <div className="grid grid-cols-3 gap-3 mb-4 px-1">
        <div className="flex items-center gap-2.5 rounded-xl bg-secondary/60 border border-border px-3 py-2.5">
          <Truck size={24} className="text-primary shrink-0" strokeWidth={1.6} />
          <div className="text-[13px] leading-tight">
            <div className="font-bold text-foreground">Abidjan, Bassam, Bingerville</div>
            <div className="text-foreground/70">Livraison en 24h</div>
          </div>
        </div>
        <div className="flex items-center gap-2.5 rounded-xl bg-secondary/60 border border-border px-3 py-2.5">
          <Shield size={24} className="text-primary shrink-0" strokeWidth={1.6} />
          <div className="text-[13px] font-bold text-foreground">Paiements sécurisés</div>
        </div>
        <div className="flex items-center gap-2.5 rounded-xl bg-secondary/60 border border-border px-3 py-2.5">
          <RotateCcw size={24} className="text-primary shrink-0" strokeWidth={1.6} />
          <div className="text-[13px] font-bold text-foreground">Retours et Remboursements assurés</div>
        </div>
      </div>

      {/* Accordion */}
      <div className="space-y-2">
        {items.map((it) => {
          const isOpen = openId === it.id;
          return (
            <div key={it.id} className="rounded-xl border border-border overflow-hidden bg-white">
              <button
                onClick={() => toggle(it.id)}
                className="w-full flex items-center gap-3 px-4 py-3 hover:bg-secondary/40 transition-colors"
                aria-expanded={isOpen}
              >
                <div className="w-[38px] h-[38px] rounded-lg bg-[#FFF8E1] flex items-center justify-center text-[20px] shrink-0">
                  <span aria-hidden>{it.emoji}</span>
                </div>
                <span className="flex-1 text-left text-[14px] font-bold text-foreground">{it.title}</span>
                <ChevronDown
                  size={18}
                  className={`text-muted-foreground transition-transform ${isOpen ? "rotate-180" : ""}`}
                />
              </button>
              {isOpen && (
                <div className="px-4 pb-4 pt-1 bg-[#FFF8E1]/30 animate-in fade-in slide-in-from-top-1 duration-150">
                  {it.body}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default DesktopHoverBand;

/* ─────────────────────────────────────────────────────────────────
 * AccountPanel — vertical AliExpress-style "Mon Compte" dropdown
 * Inline auth (login / signup) without leaving the page.
 * ───────────────────────────────────────────────────────────────── */

const AVATARS = ["👶", "🧒", "👧", "👦", "👩", "👨"];

/** Convert a phone-only input into a synthetic email accepted by Supabase. */
const phoneToEmail = (raw: string) => {
  const digits = raw.replace(/\D/g, "");
  return `bb${digits}@phone.babybooom.io`;
};
/** Deterministic password derived from phone digits — enables OTP-less login. */
const phoneToPassword = (raw: string) => {
  const digits = raw.replace(/\D/g, "");
  return `BB!${digits}#v1`;
};
const isEmail = (s: string) => /\S+@\S+\.\S+/.test(s.trim());

type AccountView = "menu" | "login" | "signup" | "welcome";

const AccountPanel = ({ onClose }: { onClose: () => void }) => {
  const navigate = useNavigate();
  const { user, signIn, signUp, signOut } = useAuth();
  const { favoritesCount } = useFavoriteIds();
  const [view, setView] = useState<AccountView>("menu");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // form state
  const [identifier, setIdentifier] = useState("");
  const [fullName, setFullName] = useState("");
  const [avatarIdx, setAvatarIdx] = useState(0);

  const requireAuth = (target: string) => {
    if (user) {
      navigate(target);
      onClose();
    } else {
      setError(null);
      setView("login");
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!identifier.trim()) return;
    setBusy(true);
    const email = isEmail(identifier) ? identifier.trim() : phoneToEmail(identifier);
    const password = isEmail(identifier) ? "BB!email#v1" : phoneToPassword(identifier);
    const { error } = await signIn(email, password);
    setBusy(false);
    if (error) {
      setError("Numéro inconnu. Inscrivez-vous d'abord.");
    } else {
      setView("menu");
      setIdentifier("");
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!fullName.trim() || !identifier.trim()) return;
    setBusy(true);
    const email = isEmail(identifier) ? identifier.trim() : phoneToEmail(identifier);
    const password = isEmail(identifier) ? "BB!email#v1" : phoneToPassword(identifier);
    const { error } = await signUp(email, password, fullName.trim());
    if (error && !/already/i.test(error.message || "")) {
      setBusy(false);
      setError(error.message || "Erreur lors de l'inscription.");
      return;
    }
    // auto sign-in
    await signIn(email, password);
    setBusy(false);
    setView("welcome");
  };

  /* ── Connected user menu ── */
  if (user && view === "menu") {
    return (
      <PanelShell>
        <div className="px-5 pt-5 pb-3 flex items-center gap-3 border-b border-border">
          <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center text-2xl">
            {AVATARS[avatarIdx]}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[14px] font-bold text-foreground truncate">
              {user.user_metadata?.full_name || "Mon compte"}
            </div>
            <div className="text-[12px] text-muted-foreground truncate">
              {user.email}
            </div>
          </div>
        </div>
        <MenuList
          items={[
            { icon: Package, color: "#3a6a8f", title: "Mes commandes", subtitle: "Suivre & historique", onClick: () => { navigate("/mes-commandes"); onClose(); } },
            { icon: Heart, color: "#e74c3c", title: "Mes favoris", subtitle: `${favoritesCount} produit(s) sauvegardé(s)`, onClick: () => { navigate("/favoris"); onClose(); } },
            { icon: Bell, color: "#f39c12", title: "Alertes promo & restockages", subtitle: "Notifications & offres", onClick: () => { navigate("/profil"); onClose(); } },
            { icon: User, color: "#27ae60", title: "Mes infos", subtitle: "Profil & adresses", onClick: () => { navigate("/profil"); onClose(); } },
          ]}
        />
        <FooterPerk />
        <div className="px-5 py-3 border-t border-border">
          <button
            onClick={async () => { await signOut(); onClose(); }}
            className="w-full text-[13px] text-muted-foreground hover:text-foreground transition-colors"
          >
            Se déconnecter
          </button>
        </div>
      </PanelShell>
    );
  }

  /* ── Guest menu ── */
  if (view === "menu") {
    return (
      <PanelShell>
        <div className="px-5 pt-5 pb-4 space-y-2.5">
          <button
            onClick={() => { setError(null); setView("login"); }}
            className="w-full rounded-full bg-[#1a1a2e] text-white text-[15px] font-semibold py-[13px] hover:bg-black transition-colors"
          >
            Se connecter
          </button>
          <button
            onClick={() => { setError(null); setView("signup"); }}
            className="w-full rounded-full bg-accent-gold text-[#5a3a00] text-[15px] font-semibold py-[13px] hover:brightness-95 transition-all"
          >
            S'inscrire
          </button>
        </div>
        <div className="px-5">
          <div className="border-t border-border" />
          <div className="text-[11px] text-muted-foreground uppercase tracking-wide pt-3 pb-1">
            Mon espace
          </div>
        </div>
        <MenuList
          items={[
            { icon: Package, color: "#3a6a8f", title: "Mes commandes", subtitle: "Suivre & historique", onClick: () => requireAuth("/mes-commandes") },
            { icon: Heart, color: "#e74c3c", title: "Mes favoris", subtitle: "Produits sauvegardés", onClick: () => requireAuth("/favoris") },
            { icon: Bell, color: "#f39c12", title: "Alertes promo & restockages", subtitle: "Notifications & offres", onClick: () => { setError(null); setView("login"); } },
            { icon: User, color: "#27ae60", title: "Mes infos", subtitle: "Profil & adresses", onClick: () => requireAuth("/profil") },
          ]}
        />
        <FooterPerk />
      </PanelShell>
    );
  }

  /* ── LOGIN form ── */
  if (view === "login") {
    return (
      <PanelShell>
        <FormHeader title="Se connecter" onBack={() => setView("menu")} />
        <form onSubmit={handleSignIn} className="px-5 pb-5 space-y-3">
          <input
            type="text"
            placeholder="Numéro WhatsApp ou téléphone"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            className="w-full rounded-lg border border-border px-4 py-3 text-[14px] focus:outline-none focus:ring-2 focus:ring-primary/40"
            required
          />
          {error && <p className="text-[12px] text-destructive">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-full bg-[#3a6a8f] text-white text-[15px] font-semibold py-3 hover:bg-[#2f5774] transition-colors disabled:opacity-60"
          >
            {busy ? "Connexion..." : "Se connecter"}
          </button>
          <SocialBlock />
          <p className="text-center text-[12px] text-muted-foreground pt-1">
            Pas encore de compte ?{" "}
            <button type="button" onClick={() => { setError(null); setView("signup"); }} className="text-primary font-semibold hover:underline">
              S'inscrire
            </button>
          </p>
        </form>
      </PanelShell>
    );
  }

  /* ── SIGNUP form ── */
  if (view === "signup") {
    return (
      <PanelShell>
        <FormHeader title="Créer un compte" onBack={() => setView("menu")} />
        <form onSubmit={handleSignUp} className="px-5 pb-5 space-y-3">
          <input
            type="text"
            placeholder="Prénom & Nom"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full rounded-lg border border-border px-4 py-3 text-[14px] focus:outline-none focus:ring-2 focus:ring-primary/40"
            required
          />
          <input
            type="text"
            placeholder="Numéro WhatsApp ou téléphone"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            className="w-full rounded-lg border border-border px-4 py-3 text-[14px] focus:outline-none focus:ring-2 focus:ring-primary/40"
            required
          />
          <div>
            <div className="text-[12px] text-muted-foreground mb-2">Choisissez un avatar</div>
            <div className="grid grid-cols-6 gap-2">
              {AVATARS.map((a, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setAvatarIdx(i)}
                  className={`aspect-square rounded-full text-2xl flex items-center justify-center border-2 transition-colors ${
                    avatarIdx === i ? "border-primary bg-primary/10" : "border-border bg-secondary"
                  }`}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>
          {error && <p className="text-[12px] text-destructive">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-full bg-accent-gold text-[#5a3a00] text-[15px] font-semibold py-3 hover:brightness-95 transition-all disabled:opacity-60"
          >
            {busy ? "Création..." : "Créer mon compte"}
          </button>
          <SocialBlock />
        </form>
      </PanelShell>
    );
  }

  /* ── WELCOME screen ── */
  return (
    <PanelShell>
      <div className="px-6 py-7 text-center space-y-3">
        <div className="text-4xl">🎉</div>
        <h3 className="text-[16px] font-extrabold text-foreground">Bienvenue chez Baby Booom !</h3>
        <p className="text-[13px] text-foreground/80 leading-relaxed">
          Vous êtes maintenant membre. Pour vous connecter, entrez simplement votre numéro de téléphone.
        </p>
        <div className="rounded-xl bg-[#FFF8E1] border border-accent-gold/40 p-3 text-[12.5px] text-foreground/85 leading-snug text-left">
          ✅ Vous bénéficiez de la <strong>livraison gratuite</strong> sur tous vos achats dès <strong>50 000 FCFA</strong> (Abidjan, Bassam, Bingerville).
        </div>
        <button
          onClick={() => setView("menu")}
          className="w-full rounded-full bg-[#1a1a2e] text-white text-[14px] font-semibold py-3 hover:bg-black transition-colors"
        >
          Continuer
        </button>
      </div>
    </PanelShell>
  );
};

const PanelShell = ({ children }: { children: React.ReactNode }) => (
  <div className="overflow-hidden">{children}</div>
);

const FormHeader = ({ title, onBack }: { title: string; onBack: () => void }) => (
  <div className="flex items-center gap-3 px-5 pt-4 pb-3 border-b border-border">
    <button onClick={onBack} className="p-1 -ml-1 rounded-md hover:bg-secondary text-muted-foreground" aria-label="Retour">
      <ChevronRight size={18} className="rotate-180" />
    </button>
    <h3 className="text-[15px] font-bold text-foreground">{title}</h3>
  </div>
);

const MenuList = ({
  items,
}: {
  items: { icon: LucideIcon; color: string; title: string; subtitle: string; onClick: () => void }[];
}) => (
  <ul className="py-1">
    {items.map((it, i) => {
      const Icon = it.icon;
      return (
        <li key={i}>
          <button
            onClick={it.onClick}
            className="w-full flex items-center gap-3 px-5 py-2.5 hover:bg-[#f7f7f7] transition-colors text-left"
          >
            <span
              className="w-[34px] h-[34px] rounded-lg flex items-center justify-center shrink-0"
              style={{ backgroundColor: `${it.color}20` }}
            >
              <Icon size={17} style={{ color: it.color }} strokeWidth={1.9} />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-[14px] font-bold text-foreground leading-tight truncate">{it.title}</span>
              <span className="block text-[12px] text-muted-foreground truncate">{it.subtitle}</span>
            </span>
            <ChevronRight size={16} className="text-muted-foreground shrink-0" />
          </button>
        </li>
      );
    })}
  </ul>
);

const FooterPerk = () => (
  <div className="m-3 mt-2 rounded-xl bg-[#FFF8E1] border border-accent-gold/30 px-4 py-3 flex items-center gap-2.5">
    <Gift size={20} className="text-[#b8860b] shrink-0" strokeWidth={1.8} />
    <span className="text-[12.5px] text-foreground/85 leading-snug">
      <strong>Membres :</strong> livraison offerte dès 50 000 FCFA
    </span>
  </div>
);

const SocialBlock = () => (
  <div className="space-y-2.5 pt-2">
    <div className="flex items-center gap-3">
      <div className="flex-1 h-px bg-border" />
      <span className="text-[11px] text-muted-foreground uppercase">Ou continuer avec</span>
      <div className="flex-1 h-px bg-border" />
    </div>
    <GoogleAuthButton />
  </div>
);
