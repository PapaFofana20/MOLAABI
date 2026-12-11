import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { DocumentTitle } from "@/components/layout/DocumentTitle";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { ToastProvider } from "@/components/ui/Toast";
import AdminLoginPage from "@/pages/admin/AdminLoginPage";
import AdminUsersPage from "@/pages/admin/AdminUsersPage";
import AnalyticsPage from "@/pages/admin/AnalyticsPage";
import CategoriesPage from "@/pages/admin/CategoriesPage";
import CustomersPage from "@/pages/admin/CustomersPage";
import DashboardPage from "@/pages/admin/DashboardPage";
import InventoryPage from "@/pages/admin/InventoryPage";
import OrderDetailsPage from "@/pages/admin/OrderDetailsPage";
import OrdersPage from "@/pages/admin/OrdersPage";
import ProductEditorPage from "@/pages/admin/ProductEditorPage";
import ProductsPage from "@/pages/admin/ProductsPage";
import SettingsPage from "@/pages/admin/SettingsPage";
import AboutPage from "@/pages/public/AboutPage";
import CartPage from "@/pages/public/CartPage";
import CheckoutPage from "@/pages/public/CheckoutPage";
import CollectionPage from "@/pages/public/CollectionPage";
import ContactPage from "@/pages/public/ContactPage";
import CustomCoffretPage from "@/pages/public/CustomCoffretPage";
import HomePage from "@/pages/public/HomePage";
import NotFoundPage from "@/pages/public/NotFoundPage";
import OrderConfirmationPage from "@/pages/public/OrderConfirmationPage";
import OrderReceiptPage from "@/pages/public/OrderReceiptPage";
import PrivacyPolicyPage from "@/pages/public/PrivacyPolicyPage";
import ProductDetailsPage from "@/pages/public/ProductDetailsPage";
import ShopPage from "@/pages/public/ShopPage";
import TermsOfSalePage from "@/pages/public/TermsOfSalePage";

/**
 * BrowserRouter : nécessite des règles de rewrite sur le serveur statique
 * (toutes les routes redirigées vers index.html) pour fonctionner en production.
 */
export default function App() {
  return (
    <BrowserRouter>
      <DocumentTitle />
      <ToastProvider>
        <ErrorBoundary>
          <Routes>
          <Route element={<PublicLayout />}>
            <Route index element={<HomePage />} />
            <Route path="boutique" element={<ShopPage />} />
            <Route path="a-propos" element={<AboutPage />} />
            <Route path="contact" element={<ContactPage />} />
            <Route path="produit/:slug" element={<ProductDetailsPage />} />
            <Route path="categorie/:slug" element={<CollectionPage />} />
            <Route path="coffrets-personnalises" element={<CustomCoffretPage />} />
            <Route path="panier" element={<CartPage />} />
            <Route path="commande" element={<CheckoutPage />} />
            <Route path="commande/confirmation/:orderNumber" element={<OrderConfirmationPage />} />
            <Route path="commande/:orderNumber/recu" element={<OrderReceiptPage />} />
            <Route path="politique-de-confidentialite" element={<PrivacyPolicyPage />} />
            <Route path="conditions-generales-de-vente" element={<TermsOfSalePage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>

          <Route path="admin/login" element={<AdminLoginPage />} />
          <Route path="admin" element={<AdminLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="produits" element={<ProductsPage />} />
            <Route path="categories" element={<CategoriesPage />} />
            <Route path="produits/nouveau" element={<ProductEditorPage />} />
            <Route path="produits/:id" element={<ProductEditorPage />} />
            <Route path="commandes" element={<OrdersPage />} />
            <Route path="commandes/:id" element={<OrderDetailsPage />} />
            <Route path="clients" element={<CustomersPage />} />
            <Route path="stocks" element={<InventoryPage />} />
            <Route path="statistiques" element={<AnalyticsPage />} />
            <Route path="parametres" element={<SettingsPage />} />
            <Route path="administrateurs" element={<AdminUsersPage />} />
          </Route>
        </Routes>
        </ErrorBoundary>
      </ToastProvider>
    </BrowserRouter>
  );
}
