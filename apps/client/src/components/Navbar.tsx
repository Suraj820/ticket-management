import { useNavigate, useLocation } from 'react-router-dom';
import { LogOut, Ticket, User, Users, LayoutDashboard, LayoutPanelLeft } from 'lucide-react';
import { signOut, useSession } from '../lib/auth.client';
import ThemeToggle from './ThemeToggle';

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { data: session } = useSession();

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  if (!session) return null;

  const role = (session.user as any).role;
  const currentPath = location.pathname;

  return (
    <nav className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b border-border transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-3">
              <div className="bg-primary p-2 rounded-xl text-primary-foreground shadow-sm shadow-primary/20">
                <Ticket className="w-5 h-5" />
              </div>
              <span className="font-bold text-xl tracking-tight text-foreground hidden sm:block">
                {role === 'admin' ? 'Helpdesk' : 'TicketMaster'}
              </span>
            </div>
            
            <div className="hidden sm:flex items-center gap-2 border-l border-border pl-6">
              <button
                onClick={() => navigate('/')}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                  currentPath === '/' 
                    ? 'bg-primary/10 text-primary' 
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <LayoutPanelLeft className="w-4 h-4" />
                <span>Dashboard</span>
              </button>

              <button
                onClick={() => navigate('/tickets')}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                  currentPath.startsWith('/tickets') 
                    ? 'bg-primary/10 text-primary' 
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Tickets</span>
              </button>

              {role === 'admin' && (
                <button
                  onClick={() => navigate('/users')}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                    currentPath === '/users' 
                      ? 'bg-primary/10 text-primary' 
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  <span>Users</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <ThemeToggle />
            
            <div className="hidden md:flex items-center gap-2 text-muted-foreground bg-muted/50 px-4 py-1.5 rounded-xl border border-border">
              <User className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium text-foreground">{session.user.name || session.user.email}</span>
            </div>
            
            <button
              onClick={handleSignOut}
              className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground bg-secondary/80 hover:bg-secondary border border-border px-4 py-2 rounded-xl transition-all cursor-pointer shadow-sm"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:block">Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
