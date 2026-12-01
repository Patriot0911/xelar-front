import { IModalBaseProps } from '@/components/ui/Modal/Modal';
import { ButtonVariant } from '@/components/ui/buttons/buttons';

export interface IConfirmModalProps extends IModalBaseProps {
  description: string;
  title: string;
  isLoading?: boolean;
  confirmLabel?: string;
  /** `neon` (default) for a regular confirm; `danger` for anything destructive — and give it a verb label. */
  confirmVariant?: ButtonVariant;
  onConfirm: () => void;
  onCancel: () => void;
};
