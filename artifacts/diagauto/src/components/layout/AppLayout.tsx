import { type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import {
  LayoutDashboard,
  Calendar,
  Users,
  FileText,
  Settings,
  MapPin,
  LogOut,
  Menu,
  X,
  Wrench,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: string[];
}

const NAV_ITEMS: NavItem[] = [
  {
    href: "/tableau-de-bord",
    label: "Tableau de bord",
    icon: LayoutDashboard,
    roles: ["superadmin", "admin"],
  },
  {
    href: "/rendez-vous",
    label: "Rendez-vous",
    icon: Calendar,
    roles: ["superadmin", "admin"],
  },
  {
    href: "/utilisateurs",
    label: "Utilisateurs",
    icon: Users,
    roles: ["superadmin"],
  },
  {
    href: "/factures",
    label: "Factures",
    icon: FileText,
    roles: ["superadmin", "admin"],
  },
  {
    href: "/configuration-obd",
    label: "Config. OBD",
    icon: Settings,
    roles: ["superadmin"],
  },
  {
    href: "/ma-tournee",
    label: "Ma tournée",
    icon: MapPin,
    roles: ["technician"],
  },
  {
    href: "/mes-rendez-vous",
    label: "Mes rendez-vous",
    icon: Calendar,
    roles: ["customer"],
  },
];

interface AppLayoutProps {
  children: ReactNode;
  title?: string;
}

export function AppLayout({ children, title }: AppLayoutProps) {
  const { user, logout } = useAuth();
  const [location] = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const visibleItems = NAV_ITEMS.filter(
    (item) => user && item.roles.includes(user.role),
  );

  const handleLogout = async () => {
    await logout();
    window.location.href = import.meta.env.BASE_URL || "/";
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="p-6 border-b border-sidebar-border">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 bg-sidebar-primary rounded-lg flex items-center justify-center">
            <Wrench className="w-4 h-4 text-white" />
          </div>
          <span className="text-xl font-bold text-white tracking-tight">
            DiagAuto
          </span>
        </Link>
        <p className="text-sidebar-foreground/60 text-xs mt-1 pl-10">
          Diagnostic à domicile
        </p>
      </div>

      <nav className="flex-1 p-4 space-y-1">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const isActive = location === item.href || location.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setSidebarOpen(false)}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                isActive
                  ? "bg-sidebar-primary text-white"
                  : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-white",
              )}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-sidebar-border">
        <div className="px-3 py-2 mb-2">
          <p className="text-sidebar-foreground text-sm font-medium truncate">
            {user?.name}
          </p>
          <p className="text-sidebar-foreground/60 text-xs truncate">
            {user?.email}
          </p>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2 w-full text-sidebar-foreground hover:bg-sidebar-accent hover:text-white rounded-lg text-sm font-medium transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Se déconnecter
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-background">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 bg-sidebar border-r border-sidebar-border flex-shrink-0">
        <SidebarContent />
      </aside>

      {/* Mobile sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-64 h-full bg-sidebar shadow-xl">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="h-14 bg-card border-b border-border flex items-center px-4 gap-4 flex-shrink-0">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-1.5 text-muted-foreground hover:text-foreground rounded"
          >
            <Menu className="w-5 h-5" />
          </button>
          {title && (
            <h1 className="font-semibold text-foreground text-lg">{title}</h1>
          )}
        </header>

        {/* Page content */}
        <main className="flex-1 p-6 overflow-auto">{children}</main>
      </div>
    </div>
  );
}
