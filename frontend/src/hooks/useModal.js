import { useState, useCallback } from 'react';

/**
 * Custom hook for managing modal/dialog state
 * @param {boolean} initialIsOpen - Initial open state (default: false)
 * @param {Object} initialData - Initial data to pass to the modal (default: {})
 * @returns {Object} Modal state and handlers
 */
const useModal = (initialIsOpen = false, initialData = {}) => {
  const [isOpen, setIsOpen] = useState(initialIsOpen);
  const [data, setData] = useState(initialData);
  const [isLoading, setIsLoading] = useState(false);

  // Open the modal with optional data
  const openModal = useCallback((modalData = {}) => {
    setData(modalData);
    setIsOpen(true);
  }, []);

  // Close the modal and optionally reset data
  const closeModal = useCallback((resetData = true) => {
    if (resetData) {
      setData({});
    }
    setIsOpen(false);
  }, []);

  // Toggle the modal's open state
  const toggleModal = useCallback(() => {
    setIsOpen(prev => !prev);
  }, []);

  // Update modal data
  const updateData = useCallback((newData) => {
    setData(prev => ({
      ...prev,
      ...newData
    }));
  }, []);

  // Set loading state
  const setLoading = useCallback((loading) => {
    setIsLoading(loading);
  }, []);

  // Get modal props for components
  const getModalProps = useCallback((props = {}) => ({
    open: isOpen,
    onClose: () => closeModal(props.resetOnClose !== false),
    ...props,
  }), [isOpen, closeModal]);

  // Get trigger props for buttons/links that open the modal
  const getTriggerProps = useCallback((props = {}) => ({
    onClick: (e) => {
      if (props.onClick) {
        props.onClick(e);
      }
      if (!e.defaultPrevented) {
        openModal(props.modalData);
      }
    },
    ...props,
  }), [openModal]);

  return {
    // State
    isOpen,
    data,
    isLoading,
    
    // Actions
    openModal,
    closeModal,
    toggleModal,
    updateData,
    setLoading,
    
    // Prop getters
    getModalProps,
    getTriggerProps,
    
    // For controlled components
    modalProps: {
      open: isOpen,
      onClose: () => closeModal(),
    },
    
    // For forms inside modals
    modalFormProps: {
      onSuccess: (result) => {
        closeModal();
        return result;
      },
      onError: (error) => {
        setLoading(false);
        return error;
      },
    },
  };
};

export default useModal;
