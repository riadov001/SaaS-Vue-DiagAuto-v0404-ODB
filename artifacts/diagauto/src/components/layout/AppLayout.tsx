import { type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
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
    label: "Ma tournee",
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
      <div className="p-5 border-b border-white/10">
        <Link href="/">
          <Logo showSubtitle />
        </Link>
      </div>

      <nav className="flex-1 p-3 space-y-1">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const isActive = location === item.href || location.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setSidebarOpen(false)}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200",
                isActive
                  ? "bg-gradient-to-r from-[#CE1126] to-[#CE1126]/80 text-white shadow-lg shadow-[#CE1126]/20"
                  : "text-white/60 hover:bg-white/8 hover:text-white",
              )}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10">
        <div className="px-3 py-2 mb-2">
          <p className="text-white text-sm font-medium truncate">
            {user?.name}
          </p>
          <p className="text-white/40 text-xs truncate">
            {user?.email}
          </p>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2.5 w-full text-white/60 hover:bg-white/8 hover:text-white rounded-xl text-sm font-medium transition-all duration-200"
        >
          <LogOut className="w-4 h-4" />
          Se deconnecter
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-background">
      <aside className="hidden lg:flex lg:flex-col w-64 bg-[#0a0a0a] border-r border-white/8 flex-shrink-0">
        <SidebarContent />
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-64 h-full bg-[#0a0a0a] shadow-2xl">
            <button
              onClick={() => setSidebarOpen(false)}
              className="absolute top-4 right-4 text-white/60 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
            <SidebarContent />
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 glass border-b border-border/50 flex items-center px-4 gap-4 flex-shrink-0">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-1.5 text-muted-foreground hover:text-foreground rounded-lg"
          >
            <Menu className="w-5 h-5" />
          </button>
          {title && (
            <h1 className="font-bold text-foreground text-lg">{title}</h1>
          )}
          <div className="ml-auto">
            <ThemeToggle />
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6 overflow-auto">{children}</main>
      </div>
    </div>
  );
}
