import { Outlet } from 'react-router-dom';
import Navbar from '../components/navigation/Navbar';
import Footer from '../components/navigation/Footer';

export default function LandingLayout() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar transparent />
      <main>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
