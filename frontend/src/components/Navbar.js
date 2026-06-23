import { NavLink, Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { Leaf, ScanLine, BookOpen, Stethoscope, FlaskConical, Sprout, MapPin, BarChart3, Tractor, LogOut, Menu, X, Microscope, CloudRain } from "lucide-react";

const links = [
  { to: "/app/scanner", label: "Scanner", icon: ScanLine },
  { to: "/app/croplab", label: "CropLab", icon: Microscope },
  { to: "/app/encyclopedia", label: "Encyclopedia", icon: BookOpen },
  { to: "/app/doctor", label: "Plant Doctor", icon: Stethoscope },
  { to: "/app/nutrition", label: "Nutrition", icon: FlaskConical },
  { to: "/app/garden", label: "My Garden", icon: Sprout },
  { to: "/app/weather", label: "Weather", icon: CloudRain },
  { to: "/app/stores", label: "Stores", icon: MapPin },
  { to: "/app/impact", label: "Impact", icon: BarChart3 },
  { to: "/app/farmer", label: "Farm OS", icon: Tractor },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-50 glass border-b border-border/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link to="/app/garden" data-testid="nav-logo" className="flex items-center gap-2 shrink-0">
          <div className="h-9 w-9 rounded-full bg-primary flex items-center justify-center">
            <Leaf className="h-5 w-5 text-primary-foreground" strokeWidth={1.5} />
          </div>
          <span className="font-serif text-2xl font-semibold text-foreground tracking-tight">GreenGuide</span>
        </Link>

        <nav className="hidden lg:flex items-center gap-1">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              data-testid={`nav-${label.toLowerCase().replace(/\s+/g, "-")}`}
              className={({ isActive }) =>
                `flex items-center gap-1.5 px-3 py-2 rounded-full text-sm transition-all duration-300 ${
                  isActive ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`
              }
            >
              <Icon className="h-4 w-4" strokeWidth={1.5} />
              <span className="hidden xl:inline">{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <span className="hidden sm:block text-sm text-muted-foreground">{user?.name}</span>
          <button
            onClick={handleLogout}
            data-testid="nav-logout-btn"
            className="hidden lg:flex items-center gap-1.5 text-sm text-muted-foreground hover:text-destructive transition-colors"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.5} /> Logout
          </button>
          <button className="lg:hidden p-2" onClick={() => setOpen(!open)} data-testid="nav-mobile-toggle">
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="lg:hidden border-t border-border/60 bg-card px-4 py-3 space-y-1">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm ${
                  isActive ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-muted"
                }`
              }
            >
              <Icon className="h-4 w-4" strokeWidth={1.5} /> {label}
            </NavLink>
          ))}
          <button onClick={handleLogout} className="flex items-center gap-2 px-3 py-2.5 text-sm text-destructive w-full">
            <LogOut className="h-4 w-4" strokeWidth={1.5} /> Logout
          </button>
        </div>
      )}
    </header>
  );
}
