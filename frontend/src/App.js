import "./App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider } from "./context/AuthContext";
import { ConsentProvider } from "./context/ConsentContext";
import ConsentBanner from "./components/ConsentBanner";
import ProtectedRoute from "./components/ProtectedRoute";
import AppLayout from "./components/AppLayout";

import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import VerifyEmail from "./pages/VerifyEmail";
import ForgotPassword from "./pages/ForgotPassword";
import Scanner from "./pages/Scanner";
import CropLab from "./pages/CropLab";
import Encyclopedia from "./pages/Encyclopedia";
import Doctor from "./pages/Doctor";
import Nutrition from "./pages/Nutrition";
import MyGarden from "./pages/MyGarden";
import StoreFinder from "./pages/StoreFinder";
import Impact from "./pages/Impact";
import Farmer from "./pages/Farmer";
import Weather from "./pages/Weather";
import Contact from "./pages/Contact";

function App() {
  return (
    <div className="App">
      <ConsentProvider>
        <AuthProvider>
          <BrowserRouter>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/verify" element={<VerifyEmail />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/contact" element={<Contact />} />
            <Route
              path="/app"
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/app/garden" replace />} />
              <Route path="scanner" element={<Scanner />} />
              <Route path="croplab" element={<CropLab />} />
              <Route path="encyclopedia" element={<Encyclopedia />} />
              <Route path="doctor" element={<Doctor />} />
              <Route path="nutrition" element={<Nutrition />} />
              <Route path="garden" element={<MyGarden />} />
              <Route path="stores" element={<StoreFinder />} />
              <Route path="impact" element={<Impact />} />
              <Route path="weather" element={<Weather />} />
              <Route path="farmer" element={<Farmer />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </BrowserRouter>
          <Toaster position="top-center" richColors />
          <ConsentBanner />
        </AuthProvider>
      </ConsentProvider>
    </div>
  );
}

export default App;
