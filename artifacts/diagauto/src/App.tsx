import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/lib/auth";
import { ThemeProvider } from "@/hooks/use-theme";
import NotFound from "@/pages/not-found";
import HomePage from "@/pages/HomePage";
import BookingPage from "@/pages/BookingPage";
import LoginPage from "@/pages/LoginPage";
import RegisterPage from "@/pages/RegisterPage";
import PaymentSuccessPage from "@/pages/PaymentSuccessPage";
import PaymentCancelPage from "@/pages/PaymentCancelPage";
import DashboardPage from "@/pages/admin/DashboardPage";
import AppointmentsPage from "@/pages/admin/AppointmentsPage";
import AppointmentDetailPage from "@/pages/admin/AppointmentDetailPage";
import UsersPage from "@/pages/admin/UsersPage";
import InvoicesPage from "@/pages/admin/InvoicesPage";
import OBDConfigPage from "@/pages/admin/OBDConfigPage";
import TechnicianRoutePage from "@/pages/technician/RoutePage";
import InterventionPage from "@/pages/technician/InterventionPage";
import CustomerAppointmentsPage from "@/pages/customer/AppointmentsPage";
import OBDSimulatorPage from "@/pages/OBDSimulatorPage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 1000 * 60,
    },
  },
});

function Router() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <Switch>
      <Route path="/" component={HomePage} />
      <Route path="/reserver" component={BookingPage} />
      <Route path="/connexion" component={LoginPage} />
      <Route path="/inscription" component={RegisterPage} />
      <Route path="/paiement/succes" component={PaymentSuccessPage} />
      <Route path="/paiement/annule" component={PaymentCancelPage} />

      {/* Customer routes */}
      <Route path="/mes-rendez-vous" component={CustomerAppointmentsPage} />

      {/* Admin + Superadmin routes */}
      <Route path="/tableau-de-bord" component={DashboardPage} />
      <Route path="/rendez-vous" component={AppointmentsPage} />
      <Route path="/rendez-vous/:id" component={AppointmentDetailPage} />
      <Route path="/utilisateurs" component={UsersPage} />
      <Route path="/factures" component={InvoicesPage} />
      <Route path="/configuration-obd" component={OBDConfigPage} />
      <Route path="/obd-simulateur" component={OBDSimulatorPage} />

      {/* Technician routes */}
      <Route path="/ma-tournee" component={TechnicianRoutePage} />
      <Route path="/intervention/:id" component={InterventionPage} />

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <AuthProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <Router />
            </WouterRouter>
            <Toaster />
          </AuthProvider>
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
