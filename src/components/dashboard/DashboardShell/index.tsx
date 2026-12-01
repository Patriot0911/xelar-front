import type { PropsWithChildren } from 'react';
import styles from './styles.module.scss';
import DashboardBgEffects from '../DashboardBgEffects';
import {
  DashboardMobileNav,
  DashboardSidebar,
} from './components';

const DashboardShell = ({ children }: PropsWithChildren) => {
  return (
    <div className={styles.shell}>
      <DashboardBgEffects  />

      <DashboardSidebar />
      <div className={styles.content}>
        <main className={styles.main}>{children}</main>
      </div>

      <DashboardMobileNav />
    </div>
  );
}

export default DashboardShell;
