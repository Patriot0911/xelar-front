'use client';

import { useEffect, useId } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';
import Loading from '../Loading';
import type { IModalProps } from './Modal';
import { ModalContext } from './context';

import ModalHeader from './components/ModalHeader';
import ModalBody from './components/ModalBody';
import ModalFooter from './components/ModalFooter';
import ModalCloseButton from './components/ModalCloseButton';

import styles from './styles.module.scss';

const overlayVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
};

const modalVariants = {
  hidden: { opacity: 0, y: -20, scale: 0.95 },
  visible: { opacity: 1, y: 0, scale: 1 },
};

const Modal = ({ children, isOpen, isLoading, size = 'md', className, onClose }: IModalProps) => {
  const titleId = useId();

  useEffect(() => {
    if (!isOpen) return;

    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onEsc);

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onEsc);
    };
  }, [isOpen, onClose]);

  if (typeof window !== 'object') {
    return null;
  }

  return createPortal(
    <MotionConfig reducedMotion="user">
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className={styles.overlay}
          onClick={onClose}
          variants={overlayVariants}
          initial='hidden'
          animate='visible'
          exit='hidden'
          transition={{ duration: 0.3 }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className={cn(styles.modal, styles[size], className)}
            variants={modalVariants}
            initial='hidden'
            animate='visible'
            exit='hidden'
            transition={{ duration: 0.2, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
          >
            <ModalContext.Provider value={{ titleId, onClose }}>
              {children}
            </ModalContext.Provider>
            <motion.div
              className={
                cn(
                  styles['loading-overlay'],
                  !isLoading && styles['loading-overlay__hidden']
                )
              }
              initial={{ opacity: 0 }}
              animate={{ opacity: isLoading ? 1 : 0 }}
              transition={{ duration: 0.2 }}
            >
              {isLoading && <Loading />}
            </motion.div>
          </motion.div>
          </motion.div>
      )}
    </AnimatePresence>
    </MotionConfig>,
    document.body
  );
}

Modal.ModalHeader = ModalHeader;
Modal.ModalBody = ModalBody;
Modal.ModalFooter = ModalFooter;
Modal.CloseButton = ModalCloseButton;

export default Modal;
