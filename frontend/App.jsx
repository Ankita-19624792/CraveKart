import { BrowserRouter } from 'react-router-dom';
import ToastContainer from './components/common/ToastContainer';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { DataProvider } from './context/DataContext';
import { LocationProvider } from './context/LocationContext';
import { ToastProvider } from './context/ToastContext';
import AppRoutes from './routes/AppRoutes';
export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <LocationProvider>
            <DataProvider>
              <CartProvider>
                <AppRoutes />
                <ToastContainer />
              </CartProvider>
            </DataProvider>
          </LocationProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}