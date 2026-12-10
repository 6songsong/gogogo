import { useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './components/AppLayout';
import ProtectedRoute from './components/ProtectedRoute';
import Admin from './pages/Admin';
import AiSettingsPage from './pages/AiSettings';
import ChangePassword from './pages/ChangePassword';
import Chat from './pages/Chat';
import ChatRoom from './pages/ChatRoom';
import Coach from './pages/Coach';
import Diet from './pages/Diet';
import Equipment from './pages/Equipment';
import EquipmentDetail from './pages/EquipmentDetail';
import Gear from './pages/Gear';
import GearDetail from './pages/GearDetail';
import Home from './pages/Home';
import Login from './pages/Login';
import Me from './pages/Me';
import PlanDayPage from './pages/PlanDay';
import PlanDetail from './pages/PlanDetail';
import PlanNew from './pages/PlanNew';
import Plans from './pages/Plans';
import Rugby from './pages/Rugby';
import SharedPlan from './pages/SharedPlan';
import WalletPage from './pages/Wallet';
import { useAuthStore } from './store/auth';

export default function App() {
  const bootstrap = useAuthStore((state) => state.bootstrap);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/s/:token" element={<SharedPlan />} />
      <Route element={<AppLayout />}>
        <Route index element={<Home />} />
        <Route path="plans" element={<Plans />} />
        <Route path="plans/new" element={<PlanNew />} />
        <Route path="diet" element={<Diet />} />
        <Route path="gear" element={<Gear />} />
        <Route path="gear/:id" element={<GearDetail />} />
        <Route path="equipment" element={<Equipment />} />
        <Route path="equipment/:id" element={<EquipmentDetail />} />
        <Route path="rugby" element={<Rugby />} />
        <Route element={<ProtectedRoute />}>
          <Route path="plans/:id" element={<PlanDetail />} />
          <Route path="plans/:id/day/:day" element={<PlanDayPage />} />
          <Route path="chat" element={<Chat />} />
          <Route path="chat/:roomId" element={<ChatRoom />} />
          <Route path="coach" element={<Coach />} />
          <Route path="me" element={<Me />} />
          <Route path="me/password" element={<ChangePassword />} />
          <Route path="me/ai" element={<AiSettingsPage />} />
          <Route path="me/wallet" element={<WalletPage />} />
          <Route path="admin" element={<Admin />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
