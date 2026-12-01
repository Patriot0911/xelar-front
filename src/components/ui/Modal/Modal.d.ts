/** Width template: sm 420 · md 520 (default) · lg 640 · xl 760. */
export type ModalSize = 'sm' | 'md' | 'lg' | 'xl';

export interface IModalBaseProps {
  isOpen: boolean;
  onClose: () => void;
};

export interface IModalProps extends IModalBaseProps {
  children: React.ReactNode;
  isLoading?: boolean;
  /** Max width from the template; the modal is always full width below it. */
  size?: ModalSize;
  className?: string;
};
