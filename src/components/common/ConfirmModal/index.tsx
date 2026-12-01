import Modal from '@/components/ui/Modal';
import { IConfirmModalProps } from './ConfirmModal';
import Button from '@/components/ui/buttons/Button';

const ConfirmModal = ({
  title,
  description,
  confirmLabel = 'Confirm',
  confirmVariant = 'neon',
  onCancel,
  onConfirm,
  ...props
}: IConfirmModalProps) => {
  return (
    <Modal
      size="sm"
      {...props}
    >
      <Modal.ModalHeader
        category={'Confirmation'}
        title={title}
        description={description}
      />
      <Modal.ModalFooter>
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          variant={confirmVariant}
          onClick={onConfirm}
          isLoading={props.isLoading}
        >
          {confirmLabel}
        </Button>
      </Modal.ModalFooter>
    </Modal>
  )
}

export default ConfirmModal;
