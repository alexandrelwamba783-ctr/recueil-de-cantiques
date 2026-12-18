import { BrowserRouter, Link, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { AppLayout } from "./components/AppLayout";
import { EtatVide } from "./components/Etats";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { SyncProvider } from "./context/SyncContext";
import { AccueilPage } from "./pages/AccueilPage";
import { CantiquePage } from "./pages/CantiquePage";
import { ComptePage } from "./pages/ComptePage";
import { ConnexionPage } from "./pages/ConnexionPage";
import { FavorisPage } from "./pages/FavorisPage";
import { CategoriesPage } from "./pages/gestion/CategoriesPage";
import { FormulaireCantiquePage } from "./pages/gestion/FormulaireCantiquePage";
import { MembresPage } from "./pages/gestion/MembresPage";
import { InscriptionPage } from "./pages/InscriptionPage";
import { IntrouvablePage } from "./pages/IntrouvablePage";
import { RecherchePage } from "./pages/RecherchePage";
import { RecueilPage } from "./pages/RecueilPage";

function RouteProtegee() {
  const { utilisateur } = useAuth();
  const localisation = useLocation();

  if (!utilisateur) {
    return (
      <Navigate
        to="/connexion"
        replace
        state={{ depuis: `${localisation.pathname}${localisation.search}` }}
      />
    );
  }

  return (
    <SyncProvider>
      <AppLayout />
    </SyncProvider>
  );
}

function RouteAdmin() {
  const { utilisateur, estAdmin } = useAuth();
  const localisation = useLocation();

  if (!utilisateur) {
    return (
      <Navigate
        to="/connexion"
        replace
        state={{ depuis: `${localisation.pathname}${localisation.search}` }}
      />
    );
  }

  if (!estAdmin) {
    return (
      <div className="page-introuvable">
        <EtatVide
          titre="Accès réservé aux administrateurs"
          description="Vous n'avez pas les droits nécessaires pour accéder à la gestion du recueil."
        >
          <Link to="/recueil" className="bouton bouton--primaire">
            Retour au recueil
          </Link>
        </EtatVide>
      </div>
    );
  }

  return <Outlet />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/inscription" element={<InscriptionPage />} />
          <Route path="/connexion" element={<ConnexionPage />} />
          <Route element={<RouteProtegee />}>
            <Route path="/" element={<AccueilPage />} />
            <Route path="/recherche" element={<RecherchePage />} />
            <Route path="/recueil" element={<RecueilPage />} />
            <Route path="/cantiques/:id" element={<CantiquePage />} />
            <Route path="/favoris" element={<FavorisPage />} />
            <Route path="/compte" element={<ComptePage />} />
            <Route path="/gestion" element={<RouteAdmin />}>
              <Route
                path="cantiques/nouveau"
                element={<FormulaireCantiquePage />}
              />
              <Route
                path="cantiques/:id/modifier"
                element={<FormulaireCantiquePage />}
              />
              <Route path="membres" element={<MembresPage />} />
              <Route path="categories" element={<CategoriesPage />} />
            </Route>
          </Route>
          <Route path="*" element={<IntrouvablePage />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
