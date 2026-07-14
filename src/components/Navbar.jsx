import React, { useState, useEffect } from 'react';
import { Moon, Sun, Menu, X, Home, User, Briefcase, Mail } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

const Navbar = ({ theme, toggleTheme, isSidebarOpen, setIsSidebarOpen }) => {
    const location = useLocation();
    const [activePath, setActivePath] = useState(location.pathname);

    // Sync active path with location changes
    useEffect(() => {
        setActivePath(location.pathname);
    }, [location.pathname]);

    // Also listen to window scroll to capture URL path changes made by Home.jsx
    useEffect(() => {
        const handleScroll = () => {
            setActivePath(window.location.pathname);
        };
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);
    const closeMenu = () => {
        if (window.innerWidth <= 768) {
            setIsSidebarOpen(false);
        }
    };

    const menuItems = [
        { path: '/', label: 'HOME', icon: <Home size={18} /> },
        { path: '/about', label: 'ABOUT', icon: <User size={18} /> },
        { path: '/projects', label: 'PROJECTS', icon: <Briefcase size={18} /> },
        { path: '/contact', label: 'CONTACT', icon: <Mail size={18} /> },
    ];

    const isActive = (path) => {
        if (path === '/') {
            return activePath === '/' || activePath === '';
        }
        return activePath === path;
    };

    return (
        <>
            {/* Floating Menu Toggle Button (Visible when sidebar is closed) */}
            {!isSidebarOpen && (
                <button
                    className="menu-trigger-btn"
                    onClick={toggleSidebar}
                    aria-label="Open Navigation"
                    title="Open Navigation"
                >
                    <Menu size={22} />
                </button>
            )}

            {/* Sidebar Panel */}
            <div className={`game-sidebar ${isSidebarOpen ? 'open' : ''}`}>
                {/* Header with Close Button */}
                <div className="sidebar-header">
                    <button
                        className="sidebar-close-btn"
                        onClick={toggleSidebar}
                        aria-label="Close Navigation"
                        title="Close Navigation"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Navigation Links */}
                <ul className="sidebar-links">
                    {menuItems.map((item) => {
                        const active = isActive(item.path);
                        return (
                            <li key={item.path}>
                                <Link
                                    to={item.path}
                                    className={`sidebar-link ${active ? 'active' : ''}`}
                                    onClick={closeMenu}
                                >
                                    <span className="sidebar-indicator">►</span>
                                    <span className="sidebar-link-icon">{item.icon}</span>
                                    <span className="sidebar-link-text">{item.label}</span>
                                </Link>
                            </li>
                        );
                    })}
                </ul>

                {/* Bottom Control Bar */}
                <div className="sidebar-footer">
                    <button
                        onClick={toggleTheme}
                        className="pixel-btn theme-btn"
                        aria-label="Toggle Light/Dark Mode"
                        title="Toggle Light/Dark Mode"
                        style={{ width: '100%' }}
                    >
                        <span className="pixel-btn-icon">
                            {theme === 'dark' ? <Moon size={18} /> : <Sun size={18} />}
                        </span>
                        <span className="pixel-btn-text">
                            {theme === 'dark' ? 'DARK' : 'LIGHT'}
                        </span>
                    </button>
                </div>
            </div>
            
            {/* Dark overlay for mobile when sidebar is open */}
            {isSidebarOpen && <div className="sidebar-overlay" onClick={toggleSidebar}></div>}
        </>
    );
};

export default Navbar;
