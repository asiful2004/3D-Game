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
  const { initialize, isLoading } = useAuth();

  useEffect(() => {
    initialize();
  }, [initialize]);

  // Show loading only briefly during auth initialization
  if (isLoading) {
    return (
      <QueryClientProvider client={queryClient}>
        <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 flex items-center justify-center">
          <div className="text-center">
            <div className="w-8 h-8 border-2 border-blue-400 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <div className="text-white text-lg">Loading...</div>
          </div>
        </div>
      </QueryClientProvider>
    );
  }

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
