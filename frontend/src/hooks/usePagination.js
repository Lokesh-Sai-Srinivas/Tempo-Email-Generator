import { useState, useCallback, useRef } from 'react';
import { isEqual } from 'lodash';

/**
 * Custom hook for managing pagination state and logic
 * @param {Object} options - Configuration options
 * @param {number} options.initialPage - Initial page number (default: 1)
 * @param {number} options.initialPageSize - Initial number of items per page (default: 10)
 * @param {number} options.totalItems - Total number of items (for controlled mode)
 * @param {Function} options.onPageChange - Callback when page changes
 * @param {Function} options.onPageSizeChange - Callback when page size changes
 * @param {boolean} options.autoResetPage - Whether to reset to first page when filters/sorting change (default: true)
 * @returns {Object} Pagination state and utilities
 */
const usePagination = ({
  initialPage = 1,
  initialPageSize = 10,
  totalItems: controlledTotalItems,
  onPageChange,
  onPageSizeChange,
  autoResetPage = true,
} = {}) => {
  // State for uncontrolled mode
  const [uncontrolledState, setUncontrolledState] = useState({
    page: initialPage,
    pageSize: initialPageSize,
    totalItems: controlledTotalItems || 0,
  });

  // Refs to track previous values
  const prevPageRef = useRef(initialPage);
  const prevPageSizeRef = useRef(initialPageSize);
  const prevTotalItemsRef = useRef(controlledTotalItems);
  const prevFiltersRef = useRef(null);

  // Determine if we're in controlled mode
  const isControlled = controlledTotalItems !== undefined;
  
  // Get current state based on mode
  const state = isControlled 
    ? { page: initialPage, pageSize: initialPageSize, totalItems: controlledTotalItems }
    : uncontrolledState;

  const { page, pageSize, totalItems } = state;

  // Calculate derived values
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const hasNextPage = page < totalPages;
  const hasPreviousPage = page > 1;
  const offset = (page - 1) * pageSize;

  /**
   * Update pagination state (internal use)
   * @param {Object} updates - The updates to apply
   */
  const updateState = useCallback((updates) => {
    if (isControlled) {
      // In controlled mode, just call the appropriate callbacks
      if (updates.page !== undefined && updates.page !== page && onPageChange) {
        onPageChange(updates.page, pageSize);
      }
      if (updates.pageSize !== undefined && updates.pageSize !== pageSize && onPageSizeChange) {
        onPageSizeChange(updates.pageSize, updates.page || page);
      }
    } else {
      // In uncontrolled mode, update the state
      setUncontrolledState(prev => ({
        ...prev,
        ...updates,
        // Ensure page doesn't exceed total pages when page size changes
        ...(updates.pageSize && updates.page === undefined 
          ? { page: 1 } // Reset to first page when page size changes
          : {}
      }));
    }
  }, [isControlled, page, pageSize, onPageChange, onPageSizeChange]);

  /**
   * Go to a specific page
   * @param {number} newPage - The page number to go to
   */
  const setPage = useCallback((newPage) => {
    const pageNumber = Math.max(1, Math.min(newPage, totalPages));
    if (pageNumber !== page) {
      updateState({ page: pageNumber });
    }
  }, [page, totalPages, updateState]);

  /**
   * Set the number of items per page
   * @param {number} newPageSize - The number of items per page
   */
  const setPageSize = useCallback((newPageSize) => {
    const validPageSize = Math.max(1, newPageSize);
    if (validPageSize !== pageSize) {
      updateState({ pageSize: validPageSize });
    }
  }, [pageSize, updateState]);

  /**
   * Go to the next page
   */
  const nextPage = useCallback(() => {
    if (hasNextPage) {
      setPage(page + 1);
    }
  }, [hasNextPage, page, setPage]);

  /**
   * Go to the previous page
   */
  const previousPage = useCallback(() => {
    if (hasPreviousPage) {
      setPage(page - 1);
    }
  }, [hasPreviousPage, page, setPage]);

  /**
   * Go to the first page
   */
  const firstPage = useCallback(() => {
    if (page !== 1) {
      setPage(1);
    }
  }, [page, setPage]);

  /**
   * Go to the last page
   */
  const lastPage = useCallback(() => {
    if (page !== totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages, setPage]);

  /**
   * Reset pagination to initial state
   */
  const reset = useCallback(() => {
    updateState({
      page: initialPage,
      pageSize: initialPageSize,
    });
  }, [initialPage, initialPageSize, updateState]);

  /**
   * Update the total number of items
   * @param {number} newTotalItems - The new total number of items
   */
  const setTotalItems = useCallback((newTotalItems) => {
    if (isControlled) {
      console.warn('setTotalItems has no effect in controlled mode. Use the totalItems prop instead.');
      return;
    }
    
    if (newTotalItems !== totalItems) {
      setUncontrolledState(prev => ({
        ...prev,
        totalItems: newTotalItems,
        // Adjust current page if it exceeds the new total pages
        ...(page > 1 && newTotalItems <= (page - 1) * pageSize
          ? { page: Math.ceil(newTotalItems / pageSize) || 1 }
          : {}
      }));
    }
  }, [isControlled, page, pageSize, totalItems]);

  /**
   * Effect to handle auto-resetting page when filters/sorting change
   */
  const handleFiltersChange = useCallback((filters) => {
    if (!autoResetPage) return;
    
    // Check if filters have actually changed
    if (prevFiltersRef.current === null || !isEqual(prevFiltersRef.current, filters)) {
      prevFiltersRef.current = filters;
      
      // Only reset if we're not already on the first page
      if (page !== 1) {
        setPage(1);
      } else if (onPageChange) {
        // If already on first page but filters changed, trigger callback
        onPageChange(1, pageSize);
      }
    }
  }, [autoResetPage, page, pageSize, onPageChange, setPage]);

  // Track previous values for change detection
  useEffect(() => {
    if (page !== prevPageRef.current) {
      prevPageRef.current = page;
    }
    if (pageSize !== prevPageSizeRef.current) {
      prevPageSizeRef.current = pageSize;
    }
    if (totalItems !== prevTotalItemsRef.current) {
      prevTotalItemsRef.current = totalItems;
    }
  }, [page, pageSize, totalItems]);

  // Calculate the range of items being displayed
  const getItemRange = useCallback(() => {
    const start = offset + 1;
    const end = Math.min(offset + pageSize, totalItems);
    return { start, end, total: totalItems };
  }, [offset, pageSize, totalItems]);

  // Generate an array of page numbers for pagination controls
  const getPageNumbers = useCallback(({ maxButtons = 5 } = {}) => {
    const pages = [];
    const half = Math.floor(maxButtons / 2);
    let startPage = Math.max(1, page - half);
    let endPage = Math.min(totalPages, startPage + maxButtons - 1);

    if (endPage - startPage + 1 < maxButtons) {
      startPage = Math.max(1, endPage - maxButtons + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }

    return pages;
  }, [page, totalPages]);

  return {
    // State
    page,
    pageSize,
    totalItems,
    totalPages,
    hasNextPage,
    hasPreviousPage,
    offset,
    
    // Actions
    setPage,
    setPageSize,
    setTotalItems,
    nextPage,
    previousPage,
    firstPage,
    lastPage,
    reset,
    handleFiltersChange, // Call this when filters/sorting change
    
    // Utilities
    getItemRange,
    getPageNumbers,
    
    // For pagination controls
    paginationProps: {
      page,
      pageSize,
      totalItems,
      onPageChange: setPage,
      onPageSizeChange: setPageSize,
    },
    
    // For API requests
    queryParams: {
      page,
      pageSize,
      offset,
    },
  };
};

export default usePagination;

// Example usage:
/*
// Basic usage
const {
  page,
  pageSize,
  totalItems,
  totalPages,
  hasNextPage,
  hasPreviousPage,
  nextPage,
  previousPage,
  setPage,
  setPageSize,
  getItemRange,
  getPageNumbers,
  paginationProps,
  queryParams,
} = usePagination({
  initialPage: 1,
  initialPageSize: 10,
  totalItems: 100, // Omit for uncontrolled mode
  onPageChange: (newPage, pageSize) => {
    console.log(`Page changed to ${newPage} with ${pageSize} items`);
    // Fetch data for the new page
  },
  onPageSizeChange: (newPageSize, currentPage) => {
    console.log(`Page size changed to ${newPageSize}, current page: ${currentPage}`);
  },
  autoResetPage: true, // Reset to first page when filters change
});

// In your API call
const fetchData = async () => {
  const response = await api.get('/items', {
    params: {
      page: queryParams.page,
      pageSize: queryParams.pageSize,
      // ...other query params
    },
  });
  
  // In uncontrolled mode, update total items
  // setTotalItems(response.data.total);
  
  return response.data.items;
};

// In your component
return (
  <div>
    {/* Your data list */}
    
    {/* Pagination controls */}
    <div className="pagination">
      <button 
        onClick={previousPage} 
        disabled={!hasPreviousPage}
      >
        Previous
      </button>
      
      {getPageNumbers({ maxButtons: 5 }).map((pageNum) => (
        <button
          key={pageNum}
          onClick={() => setPage(pageNum)}
          className={pageNum === page ? 'active' : ''}
        >
          {pageNum}
        </button>
      ))}
      
      <button 
        onClick={nextPage} 
        disabled={!hasNextPage}
      >
        Next
      </button>
      
      <select 
        value={pageSize} 
        onChange={(e) => setPageSize(Number(e.target.value))}
      >
        {[5, 10, 20, 50].map((size) => (
          <option key={size} value={size}>
            Show {size}
          </option>
        ))}
      </select>
      
      <span>
        Showing {getItemRange().start} to {getItemRange().end} of {totalItems} items
      </span>
    </div>
  </div>
);
*/

// Usage with Material-UI Pagination
/*
import Pagination from '@mui/material/Pagination';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';

const MaterialPagination = ({ pagination }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '1rem' }}>
    <Pagination
      count={pagination.totalPages}
      page={pagination.page}
      onChange={(_, value) => pagination.onPageChange(value)}
      showFirstButton
      showLastButton
      color="primary"
    />
    
    <FormControl variant="outlined" size="small" style={{ minWidth: 120 }}>
      <InputLabel>Rows</InputLabel>
      <Select
        value={pagination.pageSize}
        onChange={(e) => pagination.onPageSizeChange(Number(e.target.value))}
        label="Rows"
      >
        {[5, 10, 25, 50, 100].map((size) => (
          <MenuItem key={size} value={size}>
            {size} rows
          </MenuItem>
        ))}
      </Select>
    </FormControl>
    
    <span style={{ marginLeft: 'auto' }}>
      {pagination.offset + 1}-{Math.min(pagination.offset + pagination.pageSize, pagination.totalItems)} of {pagination.totalItems}
    </span>
  </div>
);

// Usage:
const { paginationProps } = usePagination({
  initialPage: 1,
  initialPageSize: 10,
  totalItems: 100,
});

return <MaterialPagination pagination={paginationProps} />;
*/

// Usage with filters
/*
const [filters, setFilters] = useState({ search: '', status: 'all' });
const { handleFiltersChange, ...pagination } = usePagination();

// Call this when filters change
const handleFilterChange = (newFilters) => {
  setFilters(newFilters);
  handleFiltersChange(newFilters);
};

// Your filter component
<FilterComponent 
  filters={filters}
  onFilterChange={handleFilterChange}
/>;

// Your data fetching
useEffect(() => {
  const fetchData = async () => {
    const response = await api.get('/items', {
      params: {
        page: pagination.page,
        pageSize: pagination.pageSize,
        ...filters,
      },
    });
    
    // In uncontrolled mode
    pagination.setTotalItems(response.data.total);
    
    // Set your data
    setData(response.data.items);
  };
  
  fetchData();
}, [pagination.page, pagination.pageSize, filters]);
*/
