import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, FolderKanban, Users, LogOut, CheckSquare, Milestone, Settings } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import logo from '@/assets/logo.png';

export function Sidebar() {
  const location = useLocation();
  const { logout, user } = useAuth();

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/projects', label: 'Projects', icon: FolderKanban },
    { path: '/tasks', label: 'Tasks', icon: CheckSquare },
    { path: '/milestones', label: 'Milestones', icon: Milestone },
    { path: '/team', label: 'Team', icon: Users },
  ];

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-sidebar border-r border-sidebar-border flex flex-col shadow-xl">
      <div className="p-6 border-b border-sidebar-border">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shadow-lg">
            <img src={logo} alt="Logo" className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold font-display text-foreground">
            Project Tracker
          </h1>
        </div>
        {user && (
          <p className="text-sm text-foreground/80 mt-1 font-medium">{user.username}</p>
        )}
      </div>

      <nav className="flex-1 p-4 space-y-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname.startsWith(item.path);

          return (
            <Link key={item.path} to={item.path}>
            <div
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
                  isActive
                    ? 'bg-white/20 text-white shadow-lg'
                    : 'text-sidebar-foreground hover:bg-white/10'
                }`}
              >
                <Icon size={20} />
                <span className="font-medium">{item.label}</span>
              </div>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-sidebar-border space-y-2">
        <Link to="/settings">
          <div
            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
              location.pathname === '/settings'
                ? 'bg-white/20 text-white shadow-lg'
                : 'text-sidebar-foreground hover:bg-white/10'
            }`}
          >
            <Settings size={20} />
            <span className="font-medium">Settings</span>
          </div>
        </Link>
        <Button
          variant="ghost"
          className="w-full justify-start gap-3 text-sidebar-foreground hover:bg-white/10 hover:text-white rounded-xl transition-all duration-200"
          onClick={logout}
        >
          <LogOut size={20} />
          <span>Logout</span>
        </Button>
      </div>
    </aside>
  );
}