import { useParams, useNavigate, Link } from "react-router-dom";
import { useProduct, useProducts, useCategories } from "@/hooks/useProducts";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, RefreshCw, CheckCircle2, XCircle, Loader2 } from "lucide-react";

const Row = ({
  label,
  status,
  detail,
}: {
  label: string;
  status: "ok" | "loading" | "error" | "empty";
  detail?: string;
}) => {
  const Icon =
    status === "ok" ? CheckCircle2 : status === "loading" ? Loader2 : XCircle;
  const color =
    status === "ok"
      ? "text-green-600"
      : status === "loading"
      ? "text-amber-500"
      : status === "empty"
      ? "text-amber-600"
      : "text-destructive";
  return (
    <div className="flex items-start gap-3 py-3 border-b border-border last:border-0">
      <Icon size={20} className={`${color} ${status === "loading" ? "animate-spin" : ""} mt-0.5 shrink-0`} />
      <div className="flex-1 min-w-0">
        <p className="text-[15px] font-semibold text-foreground">{label}</p>
        {detail && (
          <p className="text-[13px] text-muted-foreground mt-0.5 break-all whitespace-pre-wrap">{detail}</p>
        )}
      </div>
    </div>
  );
};

const DiagnosticPage = () => {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const productsQ = useProducts();
  const categoriesQ = useCategories();
  const productQ = useProduct(id || "");

  const reload = () => {
    qc.invalidateQueries();
  };

  const productStatus: "ok" | "loading" | "error" | "empty" = !id
    ? "empty"
    : productQ.isLoading
    ? "loading"
    : productQ.error
    ? "error"
    : productQ.data
    ? "ok"
    : "empty";

  return (
    <div className="min-h-screen bg-background pb-12">
      <header className="sticky top-0 z-40 bg-[#4a7fa5] text-white flex items-center gap-3 px-4 h-14 shadow-md">
        <button onClick={() => navigate(-1)} aria-label="Retour">
          <ArrowLeft size={22} />
        </button>
        <h1 className="text-lg font-bold flex-1">Diagnostic produits</h1>
        <button
          onClick={reload}
          className="flex items-center gap-1.5 text-sm bg-white/15 hover:bg-white/25 transition px-3 py-1.5 rounded-lg"
        >
          <RefreshCw size={16} /> Rafraîchir
        </button>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-5 space-y-5">
        <section className="bg-card rounded-2xl p-4 border border-border">
          <h2 className="text-base font-bold text-foreground mb-1">Route actuelle</h2>
          <p className="text-sm text-muted-foreground break-all">
            ID produit (param): <span className="font-mono text-foreground">{id || "—"}</span>
          </p>
        </section>

        <section className="bg-card rounded-2xl p-4 border border-border">
          <h2 className="text-base font-bold text-foreground mb-2">État des requêtes</h2>
          <Row
            label="Liste des produits (useProducts)"
            status={
              productsQ.isLoading
                ? "loading"
                : productsQ.error
                ? "error"
                : (productsQ.data?.length || 0) > 0
                ? "ok"
                : "empty"
            }
            detail={
              productsQ.error
                ? `Erreur: ${(productsQ.error as Error).message}`
                : `Nombre: ${productsQ.data?.length ?? 0} • fetchStatus: ${productsQ.fetchStatus}`
            }
          />
          <Row
            label="Catégories (useCategories)"
            status={
              categoriesQ.isLoading
                ? "loading"
                : categoriesQ.error
                ? "error"
                : (categoriesQ.data?.length || 0) > 0
                ? "ok"
                : "empty"
            }
            detail={
              categoriesQ.error
                ? `Erreur: ${(categoriesQ.error as Error).message}`
                : `Nombre: ${categoriesQ.data?.length ?? 0}`
            }
          />
          <Row
            label="Produit ciblé (useProduct)"
            status={productStatus}
            detail={
              !id
                ? "Aucun ID — accédez à /diagnostic/:id pour tester."
                : productQ.error
                ? `Erreur: ${(productQ.error as Error).message}`
                : productQ.data
                ? `Trouvé: ${productQ.data.name}`
                : "Requête terminée mais aucun produit trouvé pour cet ID."
            }
          />
        </section>

        <section className="bg-card rounded-2xl p-4 border border-border">
          <h2 className="text-base font-bold text-foreground mb-3">Tests rapides</h2>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/"
              className="px-3 py-2 rounded-lg bg-secondary text-foreground text-sm hover:bg-muted"
            >
              Accueil
            </Link>
            <Link
              to="/categories"
              className="px-3 py-2 rounded-lg bg-secondary text-foreground text-sm hover:bg-muted"
            >
              Catégories
            </Link>
            <Link
              to="/rechercher"
              className="px-3 py-2 rounded-lg bg-secondary text-foreground text-sm hover:bg-muted"
            >
              Recherche
            </Link>
            {productsQ.data?.[0] && (
              <Link
                to={`/produit/${productsQ.data[0].id}`}
                className="px-3 py-2 rounded-lg bg-primary text-primary-foreground text-sm"
              >
                Ouvrir 1er produit
              </Link>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};

export default DiagnosticPage;