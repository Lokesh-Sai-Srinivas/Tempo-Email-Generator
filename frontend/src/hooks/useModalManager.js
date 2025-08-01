import { useState, useCallback, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';

// Default modal styles
const defaultModalStyles = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    backdropFilter: 'blur(2px)',
  },
  content: {
    backgroundColor: 'white',
    borderRadius: '8px',
    maxWidth: '90%',
    maxHeight: '90vh',
    overflow: 'auto',
    boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
    position: 'relative',
  },
  closeButton: {
    position: 'absolute',
    top: '10px',
    right: '10px',
    background: 'none',
    border: 'none',
    fontSize: '1.5rem',
    cursor: 'pointer',
    color: '#666',
  },
};

// Animation variants
const modalVariants = {
  hidden: { opacity: 0, y: 20, scale: 0.98 },
  visible: { 
    opacity: 1, 
    y: 0, 
    scale: 1,
    transition: { 
      type: 'spring', 
      damping: 25, 
      stiffness: 300 
    } 
  },
  exit: { 
    opacity: 0, 
    y: -20, 
    scale: 0.98,
    transition: { 
      duration: 0.2 
    } 
  },
};

const overlayVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 },
};

/**
 * Custom hook for managing modals throughout the application
 * @param {Object} options - Configuration options
 * @param {boolean} options.closeOnOverlayClick - Whether to close modal when clicking outside (default: true)
 * @param {boolean} options.closeOnEsc - Whether to close modal when pressing Escape key (default: true)
 * @param {Object} options.styles - Custom styles for different parts of the modal
 * @returns {Object} Modal manager utilities
 */
const useModalManager = ({
  closeOnOverlayClick = true,
  closeOnEsc = true,
  styles = {},
} = {}) => {
  const [modals, setModals] = useState({});
  const modalRoot = useRef(
    typeof document !== 'undefined' ? document.getElementById('modal-root') : null
  );

  // Create modal root if it doesn't exist
  useEffect(() => {
    if (typeof document === 'undefined') return;
    
    if (!modalRoot.current) {
      const root = document.createElement('div');
      root.id = 'modal-root';
      document.body.appendChild(root);
      modalRoot.current = root;
    }
    
    return () => {
      if (modalRoot.current && modalRoot.current.id === 'modal-root') {
        document.body.removeChild(modalRoot.current);
      }
    };
  }, []);

  // Handle Escape key to close modal
  useEffect(() => {
    if (!closeOnEsc || Object.keys(modals).length === 0) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        // Close the topmost modal
        const topModalId = Object.keys(modals).pop();
        if (topModalId) {
          closeModal(topModalId);
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [modals, closeOnEsc]);

  /**
   * Open a new modal
   * @param {string} id - Unique identifier for the modal
   * @param {React.ReactNode} content - The content to render inside the modal
   * @param {Object} options - Modal options
   * @param {Object} options.styles - Custom styles for this modal
   * @param {boolean} options.closeOnOverlayClick - Override global closeOnOverlayClick
   * @param {boolean} options.closeOnEsc - Override global closeOnEsc
   * @param {Function} options.onClose - Callback when modal is closed
   * @returns {string} The ID of the opened modal
   */
  const openModal = useCallback((id, content, {
    styles: modalStyles = {},
    closeOnOverlayClick: modalCloseOnOverlayClick,
    closeOnEsc: modalCloseOnEsc,
    onClose,
  } = {}) => {
    const modalId = id || `modal-${Date.now()}`;
    
    setModals(prevModals => ({
      ...prevModals,
      [modalId]: {
        id: modalId,
        content,
        styles: modalStyles,
        closeOnOverlayClick: modalCloseOnOverlayClick !== undefined 
          ? modalCloseOnOverlayClick 
          : closeOnOverlayClick,
        closeOnEsc: modalCloseOnEsc !== undefined 
          ? modalCloseOnEsc 
          : closeOnEsc,
        onClose,
      },
    }));
    
    // Prevent body scroll when modal is open
    document.body.style.overflow = 'hidden';
    
    return modalId;
  }, [closeOnEsc, closeOnOverlayClick]);

  /**
   * Close a specific modal by ID
   * @param {string} id - The ID of the modal to close
   */
  const closeModal = useCallback((id) => {
    setModals(prevModals => {
      const newModals = { ...prevModals };
      const modal = newModals[id];
      
      if (modal) {
        // Call the onClose callback if provided
        if (typeof modal.onClose === 'function') {
          modal.onClose();
        }
        
        delete newModals[id];
        
        // Reset body overflow if no modals are left
        if (Object.keys(newModals).length === 0) {
          document.body.style.overflow = '';
        }
      }
      
      return newModals;
    });
  }, []);

  /**
   * Close all open modals
   */
  const closeAllModals = useCallback(() => {
    Object.values(modals).forEach(modal => {
      if (typeof modal.onClose === 'function') {
        modal.onClose();
      }
    });
    
    setModals({});
    document.body.style.overflow = '';
  }, [modals]);

  /**
   * Update the content of an existing modal
   * @param {string} id - The ID of the modal to update
   * @param {React.ReactNode} newContent - The new content to render
   * @param {Object} options - New options for the modal
   */
  const updateModal = useCallback((id, newContent, options = {}) => {
    setModals(prevModals => {
      if (!prevModals[id]) return prevModals;
      
      return {
        ...prevModals,
        [id]: {
          ...prevModals[id],
          content: newContent !== undefined ? newContent : prevModals[id].content,
          ...options,
        },
      };
    });
  }, []);

  /**
   * Check if a modal with the given ID is open
   * @param {string} id - The ID of the modal to check
   * @returns {boolean} Whether the modal is open
   */
  const isModalOpen = useCallback((id) => {
    return !!modals[id];
  }, [modals]);

  /**
   * Modal component to be rendered in your app
   */
  const ModalContainer = useCallback(() => {
    if (!modalRoot.current || Object.keys(modals).length === 0) return null;

    return createPortal(
      <AnimatePresence>
        {Object.entries(modals).map(([id, modal]) => (
          <motion.div
            key={id}
            className="modal-overlay"
            style={{
              ...defaultModalStyles.overlay,
              ...styles.overlay,
              ...modal.styles.overlay,
            }}
            onClick={(e) => {
              // Close on overlay click if enabled
              if (e.target === e.currentTarget && modal.closeOnOverlayClick) {
                closeModal(id);
              }
            }}
            variants={overlayVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            transition={{ duration: 0.2 }}
          >
            <motion.div
              className="modal-content"
              style={{
                ...defaultModalStyles.content,
                ...styles.content,
                ...modal.styles.content,
              }}
              variants={modalVariants}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                className="modal-close-button"
                onClick={() => closeModal(id)}
                style={{
                  ...defaultModalStyles.closeButton,
                  ...styles.closeButton,
                  ...modal.styles.closeButton,
                }}
                aria-label="Close modal"
              >
                &times;
              </button>
              {modal.content}
            </motion.div>
          </motion.div>
        ))}
      </AnimatePresence>,
      modalRoot.current
    );
  }, [modals, styles, closeModal]);

  return {
    // State
    modals,
    isModalOpen,
    
    // Actions
    openModal,
    closeModal,
    closeAllModals,
    updateModal,
    
    // Components
    ModalContainer,
    
    // For convenience
    showModal: openModal, // Alias for openModal
    hideModal: closeModal, // Alias for closeModal
  };
};

export default useModalManager;

// Example usage:
/*
const MyComponent = () => {
  const { ModalContainer, openModal, closeModal } = useModalManager();
  
  const handleOpenModal = () => {
    openModal('example-modal', (
      <div>
        <h2>Example Modal</h2>
        <p>This is a modal example.</p>
        <button onClick={() => closeModal('example-modal')}>Close</button>
      </div>
    ), {
      closeOnOverlayClick: true,
      styles: {
        content: {
          width: '500px',
          maxWidth: '90%',
          padding: '20px',
        },
      },
    });
  };
  
  return (
    <div>
      <button onClick={handleOpenModal}>Open Modal</button>
      <ModalContainer />
    </div>
  );
};
*/
