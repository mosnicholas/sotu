import { Outlet } from 'react-router';
import { Nav } from './Nav';
import './Layout.css';

export function Layout() {
  return (
    <div className="layout">
      <Nav />
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
