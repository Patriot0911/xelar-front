import { useModalContext } from '../../context';
import ModalCloseButton from '../ModalCloseButton';
import { IModalHeaderProps } from './ModalHeader';

import styles from './styles.module.scss';

const ModalHeader = ({ description, title }: IModalHeaderProps) => {
  const { titleId } = useModalContext();

  return (
    <header className={styles.header}>
      <div className={styles.headerText}>
        <h2 id={titleId} className={styles.headerTitle}>
          {title}
        </h2>
        {description && (
          <p className={styles.headerSub}>
            {description}
          </p>
        )}
      </div>
      <ModalCloseButton className={styles.headerClose} />
    </header>
  );
}

export default ModalHeader;
