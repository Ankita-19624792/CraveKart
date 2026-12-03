import { Award, ClipboardList, Home, Search, User } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import './Common.css';
const TABS = [
  { path: '/student/home', label: 'Home', icon: Home },
  { path: '/student/search', label: 'Search', icon: Search },
  { path: '/student/rewards', label: 'Hybe', icon: Award },
  { path: '/student/orders', label: 'Orders', icon: ClipboardList },
  { path: '/student/profile', label: 'Account', icon: User },
];
export default function BottomNav() {
  const location = useLocation();
  const navigate = useNavigate();
  return (
    <nav className="ck-bottom-nav show-mobile-only" aria-label="Bottom navigation">
      {TABS.map((tab) => {
        const Icon = tab.icon;
        const active = location.pathname.startsWith(tab.path);
        return (
          <button
            key={tab.path}
            className={`ck-bottom-nav__item ${active ? 'ck-bottom-nav__item--active' : ''}`}
            onClick={() => navigate(tab.path)}
          >
            <Icon size={20} strokeWidth={active ? 2.4 : 1.9} />
            <span>{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}