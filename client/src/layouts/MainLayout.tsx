import { Outlet } from 'react-router-dom';
import Navbar from '../components/navigation/Navbar';

export default function MainLayout() {
  return (
    <div className="min-h-screen bg-offwhite">
      <Navbar />
      <main className="pt-16">
        <Outlet />
      </main>
    </div>
  );
}
