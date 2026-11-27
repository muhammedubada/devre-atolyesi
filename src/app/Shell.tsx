import { useState } from 'react';
import { NavLink, Outlet, Link } from 'react-router-dom';
import s from './shell.module.css';
import { t } from '@/i18n';
import { IconHome, IconMap, IconBook, IconLab, IconTask, IconBench, IconParts, IconCalc, IconJournal, IconSettings, IconMenu, Logo } from './icons';
import { Button } from '@/ui';
import { useProgress } from '@/store/progress';
import { goalStats } from '@/store/selectors';
import { featureNav, FeatureGlobals, OpenPaletteButton } from '@/features';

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

const linkCls = ({ isActive }: { isActive: boolean }) => `${s.link} ${isActive ? s.active : ''}`;

function NavItems({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className={s.nav} aria-label="Ana menü">
      {NAV.map(({ to, key, Icon, end }) => (
        <NavLink key={to} to={to} end={end} onClick={onNavigate} className={linkCls}>
          <span className={s.linkIcon}><Icon /></span> {t(key)}
        </NavLink>
      ))}
      <div className={s.navGroup} aria-hidden="true">Çalışma araçları</div>
      {featureNav.map(({ to, label, icon }) => (
        <NavLink key={to} to={to} onClick={onNavigate} className={linkCls}>
          <span className={s.linkIcon}>{icon}</span> {label}
        </NavLink>
      ))}
    </nav>
  );
}

function Brand({ compact }: { compact?: boolean }) {
  return (
    <Link to="/" className={`${s.brand} ${compact ? s.brandCompact : ''}`}>
      <Logo />
      <span className={s.brandText}>
        <span className={s.brandName}>{t('app.name')}</span>
        {!compact && <span className={s.brandTag}>Ohm’dan Gerber’e</span>}
      </span>
    </Link>
  );
}

/** Kenar çubuğunun altındaki küçük ilerleme göstergesi (yalnızca bilgi) */
function SideMeter() {
  const goals = useProgress((x) => x.goals);
  const st = goalStats({ goals });
  const pct = st.total ? Math.round((st.done / st.total) * 100) : 0;
  return (
    <div className={s.meter}>
      <div className={s.meterHead}>
        <span className={s.meterLabel}>Genel ilerleme</span>
        <span className={s.meterPct}>%{pct}</span>
      </div>
      <div className={s.meterTrack} aria-hidden="true"><span className={s.meterFill} style={{ inlineSize: `${pct}%` }} /></div>
      <div className={s.meterSub}>{st.done} / {st.total} hedef</div>
    </div>
  );
}

export function Shell() {
  const [open, setOpen] = useState(false);
  return (
    <div className={s.app}>
      <a href="#main" className="skip-link" onClick={(e) => { e.preventDefault(); const m = document.getElementById('main'); m?.focus(); m?.scrollIntoView(); }}>İçeriğe geç</a>
      <div className={s.backdrop} aria-hidden="true" />
      <aside className={s.side}>
        <Brand />
        <OpenPaletteButton />
        <NavItems />
        <div className={s.spacer} />
        <SideMeter />
        <NavLink to="/ayarlar" className={linkCls}><span className={s.linkIcon}><IconSettings /></span> {t('nav.settings')}</NavLink>
      </aside>
      <div className={s.main}>
        <header className={s.topbar}>
          <Brand compact />
          <div className={s.topActions}>
            <OpenPaletteButton compact />
            <Button variant="ghost" aria-label="Menüyü aç" className={s.menuBtn} onClick={() => setOpen(true)}><span className={s.menuIcon}><IconMenu /></span></Button>
          </div>
        </header>
        <main id="main" tabIndex={-1} className={s.content}>
          <Outlet />
        </main>
        <nav className={s.tabbar} aria-label="Alt menü">
          {TABS.map(({ to, key, Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `${s.tab} ${isActive ? s.tabActive : ''}`}>
              <span className={s.tabIcon}><Icon /></span> <span className={s.tabLabel}>{t(key)}</span>
            </NavLink>
          ))}
        </nav>
      </div>
      <FeatureGlobals />
      {open && (
        <div className={s.drawer} onClick={() => setOpen(false)}>
          <div className={s.drawerPanel} role="dialog" aria-modal="true" aria-label="Menü" onClick={(e) => e.stopPropagation()}>
            <NavItems onNavigate={() => setOpen(false)} />
            <div className={s.spacer} />
            <NavLink to="/ayarlar" onClick={() => setOpen(false)} className={linkCls}><span className={s.linkIcon}><IconSettings /></span> {t('nav.settings')}</NavLink>
          </div>
        </div>
      )}
    </div>
  );
}
