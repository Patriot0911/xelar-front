import { LuX } from 'react-icons/lu';
import IconButton from '../../../buttons/IconButton';
import { useModalContext } from '../../context';
import { IModalCloseButtonProps } from './ModalCloseButton';

/**
 * Close (×) for the current modal. `ModalHeader` renders it in its reserved column; use it directly
 * in modals that have a custom header (ProfileModal).
 */
const ModalCloseButton = ({ className }: IModalCloseButtonProps) => {
  const { onClose } = useModalContext();
  if (!onClose) return null;

  return (
    <IconButton
      icon={<LuX size={16} />}
      label="Close"
      size="md"
      className={className}
      onClick={onClose}
    />
  );
};

export default ModalCloseButton;
