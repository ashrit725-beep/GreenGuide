import { Outlet } from "react-router-dom";
import Navbar from "./Navbar";
import AskMyPlant from "./AskMyPlant";

export default function AppLayout() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <Outlet />
      </main>
      <AskMyPlant />
    </div>
  );
}
