import { useState } from 'react';
import { NavLink, Outlet, Link } from 'react-router-dom';
import s from './shell.module.css';
import { t } from '@/i18n';
import { IconHome, IconMap, IconBook, IconLab, IconTask, IconBench, IconParts, IconCalc, IconJournal, IconSettings, IconMenu, Logo } from './icons';
import { Button } from '@/ui';

const NAV = [
  { to: '/', key: 'nav.home', Icon: IconHome, end: true },
  { to: '/yol-haritasi', key: 'nav.roadmap', Icon: IconMap },
  { to: '/dersler', key: 'nav.lessons', Icon: IconBook },
  { to: '/lab', key: 'nav.lab', Icon: IconLab },
  { to: '/gorevler', key: 'nav.tasks', Icon: IconTask },
  { to: '/uygulamalar', key: 'nav.realworld', Icon: IconBench },
  { to: '/parcalar', key: 'nav.parts', Icon: IconParts },
  { to: '/araclar', key: 'nav.tools', Icon: IconCalc },
  { to: '/gunluk', key: 'nav.journal', Icon: IconJournal },
];
const TABS = [NAV[0], NAV[2], NAV[3], NAV[4], { ...NAV[5], key: 'nav.realworld.short' }];

function NavItems({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className={s.nav} aria-label="Ana menü">
      {NAV.map(({ to, key, Icon, end }) => (
        <NavLink key={to} to={to} end={end} onClick={onNavigate} className={({ isActive }) => `${s.link} ${isActive ? s.active : ''}`}>
          <Icon /> {t(key)}
        </NavLink>
      ))}
    </nav>
  );
}

export function Shell() {
  const [open, setOpen] = useState(false);
  return (
    <div className={s.app}>
      <a href="#main" className="skip-link" onClick={(e) => { e.preventDefault(); const m = document.getElementById('main'); m?.focus(); m?.scrollIntoView(); }}>İçeriğe geç</a>
      <aside className={s.side}>
        <Link to="/" className={s.brand}><Logo /> {t('app.name')}</Link>
        <NavItems />
        <div className={s.spacer} />
        <NavLink to="/ayarlar" className={({ isActive }) => `${s.link} ${isActive ? s.active : ''}`}><IconSettings /> {t('nav.settings')}</NavLink>
      </aside>
      <div className={s.main}>
        <header className={s.topbar}>
          <Link to="/" className={s.brand} style={{ padding: 0 }}><Logo /> {t('app.name')}</Link>
          <Button variant="ghost" aria-label="Menüyü aç" onClick={() => setOpen(true)}><span style={{ width: 22, display: 'inline-flex' }}><IconMenu /></span></Button>
        </header>
        <main id="main" tabIndex={-1} className={s.content}>
          <Outlet />
        </main>
        <nav className={s.tabbar} aria-label="Alt menü">
          {TABS.map(({ to, key, Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `${s.tab} ${isActive ? s.tabActive : ''}`}>
              <Icon /> {t(key)}
            </NavLink>
          ))}
        </nav>
      </div>
      {open && (
        <div className={s.drawer} onClick={() => setOpen(false)}>
          <div className={s.drawerPanel} role="dialog" aria-modal="true" aria-label="Menü" onClick={(e) => e.stopPropagation()}>
            <NavItems onNavigate={() => setOpen(false)} />
            <NavLink to="/ayarlar" onClick={() => setOpen(false)} className={({ isActive }) => `${s.link} ${isActive ? s.active : ''}`}><IconSettings /> {t('nav.settings')}</NavLink>
          </div>
        </div>
      )}
    </div>
  );
}
