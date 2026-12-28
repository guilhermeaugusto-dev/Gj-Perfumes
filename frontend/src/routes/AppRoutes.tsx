import {
  Routes,
  Route,
  Navigate,
  Outlet,
} from 'react-router-dom';
import SalesHistory from
  '../features/admin/sales/pages/SalesHistory';
import AdminCash from '../features/admin/cash/pages/AdminCash';
import AdminReceivables from
  '../features/admin/receivables/pages/AdminReceivables';

import SaleDetails from
  '../features/admin/sales/pages/SaleDetails';
import PublicLayout from '../layouts/PublicLayout';
import AdminLayout from '../layouts/AdminLayout';
import AdminSales from
  '../features/admin/sales/pages/AdminSales';
import ArchivedPerfumes from
  '../features/admin/trash/pages/ArchivedPerfumes';
import StockMovements from
  '../features/admin/stock/pages/StockMovements';
import AuthProvider from '../features/auth/context/AuthProvider';
import ProtectedRoute from './ProtectedRoute';

import Home from '../features/home/pages/Home';
import Catalog from '../features/catalog/pages/Catalog';
import PerfumeDetails from '../features/catalog/pages/PerfumeDetails';
import About from '../features/about/pages/About';
import Contact from '../features/contact/pages/Contact';
import CartPage from '../features/cart/pages/CartPage';

import Login from '../features/auth/pages/Login';

import Dashboard from '../features/admin/dashboard/pages/Dashboard';

import AdminPerfumes from '../features/admin/perfumes/pages/AdminPerfumes';
import CreatePerfume from
  '../features/admin/perfumes/pages/CreatePerfume';
import EditPerfume from '../features/admin/perfumes/pages/EditPerfume';
import ReceivableDetails from
  '../features/admin/receivables/pages/ReceivableDetails';
import AdminStock from
  '../features/admin/stock/pages/AdminStock';
import AdminDiscounts from
  '../features/admin/discounts/pages/AdminDiscounts';

export default function AppRoutes() {
  return (
    <Routes>

      {/* Área pública */}

      <Route element={<PublicLayout />}>

        <Route index element={<Home />} />

        <Route
          path="catalogo"
          element={<Catalog />}
        />

        <Route
          path="carrinho"
          element={<CartPage />}
        />

        <Route
          path="perfumes/:id"
          element={<PerfumeDetails />}
        />

        <Route
          path="sobre"
          element={<About />}
        />

        <Route
          path="contato"
          element={<Contact />}
        />

        <Route
          path="*"
          element={
            <div className="container">
              <h1>Página não encontrada</h1>
            </div>
          }
        />

      </Route>

      {/* Contexto administrativo */}

      <Route
        path="admin"
        element={
          <AuthProvider>
            <Outlet />
          </AuthProvider>
        }
      >

        {/* Login */}

        <Route
          path="login"
          element={<Login />}
        />

        {/* Rotas protegidas */}

        <Route element={<ProtectedRoute />}>

          <Route element={<AdminLayout />}>

            <Route
              index
              element={<Dashboard />}
            />

            <Route
              path="perfumes"
              element={<AdminPerfumes />}
            />

            <Route
              path="descontos"
              element={<AdminDiscounts />}
            />

            <Route
              path="perfumes/novo"
              element={<CreatePerfume />}
            />

            <Route
              path="perfumes/:id/editar"
              element={<EditPerfume />}
            />

            <Route
              path="estoque"
              element={<AdminStock />}
            />
            <Route
  path="lixeira"
  element={<ArchivedPerfumes />}
/>

            <Route
              path="*"
              element={
                <Navigate to="/admin" replace />
              }
            />

            <Route
  path="estoque/movimentacoes"
  element={<StockMovements />}
  
/>
<Route
  path="vendas"
  element={<AdminSales />}
/>
<Route
  path="vendas/historico"
  element={<SalesHistory />}
/>

<Route
  path="vendas/historico/:id"
  element={<SaleDetails />}
/>
<Route path="caixa" element={<AdminCash />} />
<Route
  path="recebimentos"
  element={<AdminReceivables />}
/>
<Route
  path="recebimentos/:id"
  element={<ReceivableDetails />}
/>

          </Route>

        </Route>

      </Route>

    </Routes>
  );
}