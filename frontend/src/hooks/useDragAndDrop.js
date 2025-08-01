import { useState, useRef, useCallback, useEffect } from 'react';

/**
 * Custom hook for handling drag and drop functionality
 * @param {Object} options - Configuration options
 * @param {Function} options.onDrop - Callback when files are dropped
 * @param {Function} options.onDragEnter - Callback when dragging enters the drop zone
 * @param {Function} options.onDragLeave - Callback when dragging leaves the drop zone
 * @param {Function} options.onDragOver - Callback when dragging over the drop zone
 * @param {string|Array<string>} options.accept - Accepted file types (e.g., 'image/*', ['image/png', 'image/jpeg'])
 * @param {boolean} options.multiple - Whether to allow multiple files (default: true)
 * @param {number} options.maxSize - Maximum file size in bytes
 * @param {boolean} options.disabled - Whether the drag and drop is disabled
 * @returns {Object} Drag and drop state and props
 */
const useDragAndDrop = ({
  onDrop,
  onDragEnter,
  onDragLeave,
  onDragOver,
  accept,
  multiple = true,
  maxSize,
  disabled = false,
} = {}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [dragCounter, setDragCounter] = useState(0);
  const [error, setError] = useState(null);
  const dropZoneRef = useRef(null);

  // Convert accept to array if it's a string
  const acceptedTypes = Array.isArray(accept) ? accept : accept ? [accept] : [];

  // Validate file type
  const validateFileType = useCallback((file) => {
    if (acceptedTypes.length === 0) return true;
    
    return acceptedTypes.some((type) => {
      if (type.endsWith('/*')) {
        // Handle wildcard types (e.g., 'image/*')
        const mainType = type.split('/')[0];
        return file.type.startsWith(`${mainType}/`);
      }
      return file.type === type;
    });
  }, [acceptedTypes]);

  // Validate file size
  const validateFileSize = useCallback((file) => {
    if (!maxSize) return true;
    return file.size <= maxSize;
  }, [maxSize]);

  // Handle drag enter
  const handleDragEnter = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (disabled) return;
    
    setDragCounter((prev) => {
      const newCounter = prev + 1;
      if (newCounter === 1) {
        setIsDragging(true);
        if (onDragEnter) onDragEnter(e);
      }
      return newCounter;
    });
  }, [disabled, onDragEnter]);

  // Handle drag leave
  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (disabled) return;
    
    setDragCounter((prev) => {
      const newCounter = prev - 1;
      if (newCounter === 0) {
        setIsDragging(false);
        setError(null);
        if (onDragLeave) onDragLeave(e);
      }
      return Math.max(0, newCounter);
    });
  }, [disabled, onDragLeave]);

  // Handle drag over
  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (disabled) return;
    
    if (onDragOver) onDragOver(e);
  }, [disabled, onDragOver]);

  // Handle drop
  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (disabled) return;
    
    setIsDragging(false);
    setDragCounter(0);
    setError(null);
    
    const { files } = e.dataTransfer;
    
    // Check if files were dropped
    if (!files || files.length === 0) {
      setError('No files were dropped');
      return;
    }
    
    // Check if multiple files are allowed
    if (!multiple && files.length > 1) {
      setError('Multiple files are not allowed');
      return;
    }
    
    // Validate files
    const validFiles = [];
    const invalidFiles = [];
    
    Array.from(files).forEach((file) => {
      const isTypeValid = validateFileType(file);
      const isSizeValid = validateFileSize(file);
      
      if (isTypeValid && isSizeValid) {
        validFiles.push(file);
      } else {
        let errorMessage = '';
        if (!isTypeValid) errorMessage += `Invalid file type: ${file.type}. `;
        if (!isSizeValid) errorMessage += `File too large: ${(file.size / (1024 * 1024)).toFixed(2)}MB `;
        invalidFiles.push({ file, error: errorMessage.trim() });
      }
    });
    
    // If there are invalid files, show error
    if (invalidFiles.length > 0) {
      setError(
        `Some files were not accepted: ${invalidFiles
          .map(({ file, error }) => `${file.name} (${error})`)
          .join(', ')}`
      );
    }
    
    // If there are valid files, call onDrop
    if (validFiles.length > 0 && onDrop) {
      onDrop(validFiles, invalidFiles, e);
    }
  }, [disabled, multiple, onDrop, validateFileSize, validateFileType]);

  // Set up event listeners
  useEffect(() => {
    const dropZone = dropZoneRef.current;
    if (!dropZone || disabled) return;
    
    dropZone.addEventListener('dragenter', handleDragEnter);
    dropZone.addEventListener('dragleave', handleDragLeave);
    dropZone.addEventListener('dragover', handleDragOver);
    dropZone.addEventListener('drop', handleDrop);
    
    return () => {
      dropZone.removeEventListener('dragenter', handleDragEnter);
      dropZone.removeEventListener('dragleave', handleDragLeave);
      dropZone.removeEventListener('dragover', handleDragOver);
      dropZone.removeEventListener('drop', handleDrop);
    };
  }, [handleDragEnter, handleDragLeave, handleDragOver, handleDrop, disabled]);

  // Get props for the drop zone
  const getRootProps = useCallback((props = {}) => ({
    ref: dropZoneRef,
    onDragEnter: (e) => {
      handleDragEnter(e);
      if (props.onDragEnter) props.onDragEnter(e);
    },
    onDragLeave: (e) => {
      handleDragLeave(e);
      if (props.onDragLeave) props.onDragLeave(e);
    },
    onDragOver: (e) => {
      handleDragOver(e);
      if (props.onDragOver) props.onDragOver(e);
    },
    onDrop: (e) => {
      handleDrop(e);
      if (props.onDrop) props.onDrop(e);
    },
    style: {
      position: 'relative',
      ...props.style,
    },
  }), [handleDragEnter, handleDragLeave, handleDragOver, handleDrop]);

  // Get props for the input element
  const getInputProps = useCallback((props = {}) => ({
    type: 'file',
    accept: acceptedTypes.join(','),
    multiple,
    style: { display: 'none' },
    onChange: (e) => {
      const { files } = e.target;
      if (files && files.length > 0) {
        onDrop(Array.from(files), [], e);
      }
      if (props.onChange) props.onChange(e);
    },
    ...props,
  }), [acceptedTypes, multiple, onDrop]);

  return {
    // State
    isDragging,
    error,
    
    // Refs
    dropZoneRef,
    
    // Methods
    reset: () => {
      setIsDragging(false);
      setDragCounter(0);
      setError(null);
    },
    
    // Prop getters
    getRootProps,
    getInputProps,
    
    // For direct usage if needed
    onDragEnter: handleDragEnter,
    onDragLeave: handleDragLeave,
    onDragOver: handleDragOver,
    onDrop: handleDrop,
  };
};

export default useDragAndDrop;

// Example usage:
/*
const { getRootProps, getInputProps, isDragging, error } = useDragAndDrop({
  onDrop: (files) => {
    console.log('Dropped files:', files);
    // Handle file upload
  },
  accept: ['image/*', 'application/pdf'],
  multiple: true,
  maxSize: 5 * 1024 * 1024, // 5MB
});

return (
  <div
    {...getRootProps({
      className: `drop-zone ${isDragging ? 'dragging' : ''}`,
      style: {
        border: '2px dashed #ccc',
        padding: '20px',
        textAlign: 'center',
        backgroundColor: isDragging ? '#f0f0f0' : 'transparent',
      },
    })}
  >
    <input {...getInputProps()} />
    {isDragging ? (
      <p>Drop the files here...</p>
    ) : (
      <p>Drag and drop files here, or click to select files</p>
    )}
    {error && <p style={{ color: 'red' }}>{error}</p>}
  </div>
);
*/
