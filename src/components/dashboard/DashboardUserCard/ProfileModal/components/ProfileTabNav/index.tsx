import SectionTabs from '@/components/ui/SectionTabs';
import { ISectionTabItem } from '@/components/ui/SectionTabs/SectionTabs';
import { IProfileTabNavProps, ProfileModalTab } from '../../ProfileModal';

import styles from './styles.module.scss';

const TABS: ISectionTabItem<ProfileModalTab>[] = [
  { key: 'profile', label: 'Profile' },
  { key: 'sessions', label: 'Sessions' },
  { key: 'services', label: 'Services' },
];

/** Section switch of the profile modal — the same neon-underline tabs as the detail pages. */
const ProfileTabNav = ({ activeTab, onTabChange }: IProfileTabNavProps) => (
  <div className={styles.nav}>
    <SectionTabs<ProfileModalTab>
      items={TABS}
      value={activeTab}
      onChange={onTabChange}
      label="Profile sections"
    />
  </div>
);

export default ProfileTabNav;
