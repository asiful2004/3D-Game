import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Route } from "wouter";
import { Toaster } from "@/components/ui/sonner";
import { useAuth } from "@/hooks/useAuth";
import { useEffect } from "react";

// Pages
import Home from "@/pages/Home";
import Contact from "@/pages/Contact";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import Game from "@/pages/Game";
import Lobby from "@/pages/Lobby";
import NotFound from "@/pages/not-found";

// Create query client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: false,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
  },
});

function App() {
  const { initialize } = useAuth();

  useEffect(() => {
    initialize();
  }, [initialize]);

  return (
    <QueryClientProvider client={queryClient}>
      <div className="min-h-screen bg-background text-foreground">
        {/* Routes */}
        <Route path="/" component={Home} />
        <Route path="/contact" component={Contact} />
        <Route path="/login" component={Login} />
        <Route path="/register" component={Register} />
        <Route path="/lobby" component={Lobby} />
        <Route path="/game" component={Game} />
        <Route component={NotFound} />
        
        {/* Toast notifications */}
        <Toaster />
      </div>
    </QueryClientProvider>
  );
}

export default App;
