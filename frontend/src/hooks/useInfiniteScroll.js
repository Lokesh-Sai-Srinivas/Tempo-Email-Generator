import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * Custom hook for implementing infinite scroll functionality
 * @param {Object} options - Configuration options
 * @param {Function} options.loadMore - Function to load more items
 * @param {boolean} options.hasMore - Whether there are more items to load
 * @param {number} options.threshold - Distance from bottom of container to trigger load (in pixels)
 * @param {boolean} options.initialLoad - Whether to load initial data (default: true)
 * @param {React.RefObject} options.scrollContainer - Optional custom scroll container ref
 * @returns {Object} Infinite scroll state and utilities
 */
const useInfiniteScroll = ({
  loadMore,
  hasMore,
  threshold = 200,
  initialLoad = true,
  scrollContainer,
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const observer = useRef(null);
  const loadingRef = useRef(false);
  const initialLoadRef = useRef(!initialLoad);
  const lastItemRef = useRef(null);

  // Handle loading more items
  const handleLoadMore = useCallback(async () => {
    if (loadingRef.current || !hasMore) return;

    loadingRef.current = true;
    setIsLoading(true);
    setError(null);

    try {
      const newItems = await loadMore(page);
      setItems(prevItems => [...prevItems, ...newItems]);
      setPage(prevPage => prevPage + 1);
    } catch (err) {
      console.error('Error loading more items:', err);
      setError(err);
    } finally {
      loadingRef.current = false;
      setIsLoading(false);
    }
  }, [loadMore, hasMore, page]);

  // Initial load
  useEffect(() => {
    if (initialLoadRef.current) {
      initialLoadRef.current = false;
      return;
    }

    handleLoadMore();
  }, [handleLoadMore]);

  // Set up intersection observer for infinite scroll
  useEffect(() => {
    if (isLoading || !hasMore) return;

    const targetNode = lastItemRef.current;
    if (!targetNode) return;

    const options = {
      root: scrollContainer?.current || null,
      rootMargin: `0px 0px ${threshold}px 0px`,
      threshold: 0.1,
    };

    const callback = (entries) => {
      const [entry] = entries;
      if (entry.isIntersecting) {
        handleLoadMore();
      }
    };

    observer.current = new IntersectionObserver(callback, options);
    observer.current.observe(targetNode);

    return () => {
      if (observer.current) {
        observer.current.disconnect();
      }
    };
  }, [handleLoadMore, hasMore, isLoading, scrollContainer, threshold]);

  // Reset the infinite scroll state
  const reset = useCallback(() => {
    setItems([]);
    setPage(1);
    setError(null);
    loadingRef.current = false;
    setIsLoading(false);
    initialLoadRef.current = !initialLoad;
  }, [initialLoad]);

  // Manually trigger a refresh
  const refresh = useCallback(() => {
    reset();
    handleLoadMore();
  }, [handleLoadMore, reset]);

  // Update items manually (e.g., after item removal)
  const updateItems = useCallback((updater) => {
    setItems(updater);
  }, []);

  return {
    items,
    isLoading,
    error,
    hasMore,
    page,
    lastItemRef,
    reset,
    refresh,
    updateItems,
    loadMore: handleLoadMore,
  };
};

export default useInfiniteScroll;
