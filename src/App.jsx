import { Routes, Route, Link } from "react-router-dom";
import Home from "./pages/Home.jsx";
import TicketPage from "./pages/TicketPage.jsx";
import Admin from "./pages/Admin.jsx";
import PrivacyPage from "./pages/PrivacyPage.jsx";
import DriverConfirmPage from "./pages/DriverConfirmPage.jsx";
import DealsPage from "./pages/DealsPage.jsx";
import DealBookingPage from "./pages/DealBookingPage.jsx";

export default function App() {
  return (
    <div className="min-h-full flex flex-col">
      <header className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between">
        <Link to="/" className="font-bold text-lg">🚕 taxi polarizado</Link>
        <nav className="flex gap-3 text-sm">
          <Link to="/deals" className="text-amber-400 hover:text-amber-300 font-medium">View Deals</Link>
        </nav>
      </header>
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/trip/:id" element={<TicketPage />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/driver/confirm/:id" element={<DriverConfirmPage />} />
          <Route path="/deals" element={<DealsPage />} />
          <Route path="/deals/:id" element={<DealBookingPage />} />
        </Routes>
      </main>
    </div>
  );
}
