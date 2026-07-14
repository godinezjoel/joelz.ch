import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
const Home = React.lazy(() => import('./components/Home'));
const Contact = React.lazy(() => import('./components/Contact'));
const Terms = React.lazy(() => import('./components/Terms'));
const NotFound = React.lazy(() => import('./components/NotFound'));
import Footer from './components/Footer';
import Background from './components/Background';
import Loading from './components/Loading';

function App() {
    const [theme, setTheme] = useState(() => {
        return localStorage.getItem('theme') || 'dark';
    });

    const [isSidebarOpen, setIsSidebarOpen] = useState(() => {
        return window.innerWidth > 768;
    });

    const toggleTheme = () => {
        setTheme(prev => prev === 'dark' ? 'light' : 'dark');
    };

    useEffect(() => {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('theme', theme);
    }, [theme]);

    return (
        <div className="app">
            <Background theme={theme} />
            <BrowserRouter>
                <Navbar
                    theme={theme}
                    toggleTheme={toggleTheme}
                    isSidebarOpen={isSidebarOpen}
                    setIsSidebarOpen={setIsSidebarOpen}
                />
                <div className={`main-layout ${isSidebarOpen ? 'sidebar-open' : ''}`}>
                    <React.Suspense fallback={<Loading />}>
                        <Routes>
                            <Route path="/" element={<Home />} />
                            <Route path="/about" element={<Home />} />
                            <Route path="/projects" element={<Home />} />
                            <Route path="/contact" element={<Contact />} />
                            <Route path="/terms" element={<Terms />} />
                            <Route path="*" element={<NotFound />} />
                        </Routes>
                    </React.Suspense>
                    <Footer />
                </div>
            </BrowserRouter>
        </div>
    );
}

export default App;
