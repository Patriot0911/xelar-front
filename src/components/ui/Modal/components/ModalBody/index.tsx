import { IModalBodyProps } from './ModalBody';
import { cn } from '@/lib/utils';

import styles from './styles.module.scss';

const ModalBody = ({ children, className, scrollable = false, ...props }: IModalBodyProps) => {
  return (
    <form
      {...props}
      className={cn(styles.body, scrollable && styles.scrollable, className)}
    >
      {children}
    </form>
  );
}

export default ModalBody;
