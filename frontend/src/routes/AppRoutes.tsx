import {
  Routes,
  Route,
  Navigate,
} from 'react-router-dom';

import PublicLayout from '../layouts/PublicLayout';
import AdminLayout from '../layouts/AdminLayout';

import Home from '../features/home/pages/Home';
import Catalog from '../features/catalog/pages/Catalog';
import PerfumeDetails from '../features/catalog/pages/PerfumeDetails';
import About from '../features/about/pages/About';
import Contact from '../features/contact/pages/Contact';

import Login from '../features/auth/pages/Login';

import Dashboard from '../features/admin/pages/Dashboard';

import AdminPerfumes from '../features/admin/pages/perfumes/AdminPerfumes';

import CreatePerfume from '../features/admin/pages/perfumes/CreatePerfume';

import EditPerfume from '../features/admin/pages/perfumes/EditPerfume';

import AdminStock from '../features/admin/pages/perfumes/stock/AdminStock';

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

      {/* Login administrativo */}

      <Route
        path="/admin/login"
        element={<Login />}
      />

      {/* Visualização de desenvolvimento */}

      {import.meta.env.DEV && (
        <Route
          path="/admin/preview"
          element={<AdminLayout />}
        >

          <Route
            index
            element={<Dashboard />}
          />

          <Route
            path="perfumes"
            element={<AdminPerfumes />}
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

        </Route>
      )}

      {/* Área administrativa */}

      <Route
        path="/admin/*"
        element={
          <Navigate to="/admin/login" replace />
        }
      />

    </Routes>
  );
}