import { Outlet } from 'react-router-dom';

import Header from '../components/Header/Header';
import Footer from '../components/Footer/Footer';
import { CartProvider } from '../features/cart/context/CartContext';

import styles from './PublicLayout.module.css';

export default function PublicLayout() {
  return (
    <CartProvider>
      <div className={styles.layout}>
        <Header />

        <main className={styles.content}>
          <Outlet />
        </main>

        <Footer />

      </div>
    </CartProvider>
    
  );
}