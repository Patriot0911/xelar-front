import { useModalTitleId } from '../../context';
import { IModalHeaderProps } from './ModalHeader';

import styles from './styles.module.scss';

const ModalHeader = ({ category, description, title }: IModalHeaderProps) => {
  const titleId = useModalTitleId();

  return (
    <header className={styles.header}>
      <div className={styles.headerEyebrow}>
        <span className={styles.headerEyebrowDot} aria-hidden />
        {category}
      </div>
      <h2 id={titleId} className={styles.headerTitle}>
        {title}
      </h2>
      {description && (
        <p className={styles.headerSub}>
          {description}
        </p>
      )}
    </header>
  );
}

export default ModalHeader;
