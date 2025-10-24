import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Dashboard from "./pages/Dashboard";
import Vehicles from "./pages/Vehicles";
import Drivers from "./pages/Drivers";
import Clients from "./pages/Clients";
import Routes from "./pages/Routes";
import Trailers from "./pages/Trailers";
import Trips from "./pages/Trips";
import TripForm from "./pages/TripForm";
import Maintenance from "./pages/Maintenance";
import Fuel from "./pages/Fuel";
import Users from "./pages/Users";
import Reports from "./pages/Reports";
import DriverMonthlySummary from "./pages/DriverMonthlySummary";
import DashboardLayout from "./components/DashboardLayout";

function Router() {
  return (
    <DashboardLayout>
      <Switch>
        <Route path={"/"} component={Dashboard} />
        <Route path={"/vehicles"} component={Vehicles} />
        <Route path={"/drivers"} component={Drivers} />
        <Route path={"/clients"} component={Clients} />
        <Route path={"/routes"} component={Routes} />
        <Route path={"/trailers"} component={Trailers} />
          <Route path="/trips" component={Trips} />
          <Route path="/trips/new" component={TripForm} />
          <Route path="/trips/edit/:id" component={TripForm} />
        <Route path={"/maintenance"} component={Maintenance} />
        <Route path={"/fuel"} component={Fuel} />
        <Route path={"/users"} component={Users} />
        <Route path={"/reports"} component={Reports} />
        <Route path={"/driver-monthly-summary"} component={DriverMonthlySummary} />
        <Route path={"/404"} component={NotFound} />
        <Route component={NotFound} />
      </Switch>
    </DashboardLayout>
  );
}

// NOTE: About Theme
// - First choose a default theme according to your design style (dark or light bg), than change color palette in index.css
//   to keep consistent foreground/background color across components
// - If you want to make theme switchable, pass `switchable` ThemeProvider and use `useTheme` hook

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider
        defaultTheme="light"
        // switchable
      >
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
