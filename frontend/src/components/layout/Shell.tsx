import { useEffect, useState } from 'react';
import { Routes, Route, Navigate, NavLink, useLocation } from 'react-router-dom';
import { Activity, Boxes, ChevronDown, LayoutDashboard, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { Brand } from '../common/Brand';
import { Dashboard } from '../dashboard/Dashboard';
import { InventoryPage } from '../inventory/InventoryPage';

const navItems = [
    { to: '/', label: 'Overview', icon: LayoutDashboard },
    { to: '/inventory', label: 'Inventory', icon: Boxes },
];

export function Shell() {
    const auth = useAuth();
    const location = useLocation();
    const [menu, setMenu] = useState(false);
    const [health, setHealth] = useState<boolean | null>(null);

    useEffect(() => {
        let active = true;
        const check = async () => {
            try {
                await api.health();
                if (active) setHealth(true);
            } catch {
                if (active) setHealth(false);
            }
        };
        check();
        const id = setInterval(check, 30000);
        return () => {
            active = false;
            clearInterval(id);
        };
    }, []);

    return (
        <div className="app-shell">
            <aside className={`sidebar ${menu ? 'open' : ''}`}>
                <div className="side-head">
                    <Brand />
                    <button className="icon-btn side-close" onClick={() => setMenu(false)}>
                        <X />
                    </button>
                </div>
                <div className="workspace-switch">
                    <span className="workspace-dot">C</span>
                    <div>
                        <small>WORKSPACE</small>
                        <b>CloudMesh</b>
                    </div>
                    <ChevronDown size={15} />
                </div>
                <div className="nav-label">WORKSPACE</div>
                <nav>
                    {navItems.map((n) => (
                        <NavLink
                            end={n.to === '/'}
                            key={n.to}
                            to={n.to}
                            onClick={() => setMenu(false)}
                            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                        >
                            <n.icon size={18} />
                            {n.label}
                            {n.label === 'Inventory' && <span className="nav-count">API</span>}
                        </NavLink>
                    ))}
                </nav>
                <div className="side-bottom">
                    <div className="status-card">
                        <div className="status-icon">
                            <Activity size={17} />
                        </div>
                        <div>
                            <b>API connection</b>
                            <small className={health ? 'online' : 'offline'}>
                                <i />
                                {health ? 'Responding' : 'Unavailable'}
                            </small>
                        </div>
                    </div>
                    <div className="profile">
                        <div className="avatar">{auth.user?.username?.[0]?.toUpperCase() || 'U'}</div>
                        <div className="profile-info">
                            <b>{auth.user?.username || 'Signed in'}</b>
                            <small>Workspace member</small>
                        </div>
                        <button title="Sign out" className="icon-btn logout" onClick={auth.logout}>
                            <LogOut size={17} />
                        </button>
                    </div>
                </div>
            </aside>
            {menu && <div className="backdrop" onClick={() => setMenu(false)} />}
            <main className="main-area">
                <header className="topbar">
                    <button className="icon-btn menu-toggle" onClick={() => setMenu(true)}>
                        <Menu />
                    </button>
                    <div className="breadcrumbs">
                        <span>CloudMesh</span>
                        <span>/</span>
                        <b>{location.pathname.startsWith('/inventory') ? 'Inventory' : 'Overview'}</b>
                    </div>
                    <div className="top-actions">
                        <span className={`connection ${health ? 'connected' : 'disconnected'}`}>
                            <i />
                            {health ? 'API online' : 'API offline'}
                        </span>
                        <div className="top-avatar">{auth.user?.username?.[0]?.toUpperCase() || 'U'}</div>
                    </div>
                </header>
                <div className="page-wrap">
                    <Routes>
                        <Route index element={<Dashboard />} />
                        <Route path="inventory" element={<InventoryPage />} />
                        <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                </div>
                <footer>
                    © 2026 CloudMesh <span>•</span> Hybrid cloud inventory control
                </footer>
            </main>
        </div>
    );
}