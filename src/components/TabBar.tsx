import { NavLink } from 'react-router-dom';
import { IconCalendar, IconHome, IconStore } from './Icons';

export function TabBar() {
  const cls = ({ isActive }: { isActive: boolean }) => 'tab' + (isActive ? ' on' : '');
  return (
    <nav className="tabbar" aria-label="Principal">
      <div className="tabbar-inner">
        <NavLink to="/" end className={cls}><IconHome size={22} />Inicio</NavLink>
        <NavLink to="/mis-citas" className={cls}><IconCalendar size={22} />Mis citas</NavLink>
        <NavLink to="/panel" className={cls}><IconStore size={22} />Mi comercio</NavLink>
      </div>
    </nav>
  );
}
