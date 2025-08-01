import { useState, useEffect, useCallback } from 'react';

/**
 * Custom hook for handling media queries
 * @param {string} query - The media query string (e.g. '(min-width: 768px)')
 * @param {boolean} [defaultState=false] - Default state before the first match
 * @returns {boolean} Whether the media query matches
 */
const useMediaQuery = (query, defaultState = false) => {
  const [matches, setMatches] = useState(defaultState);
  
  // Get the correct window.matchMedia function, even in SSR
  const getMatches = useCallback((queryString) => {
    if (typeof window === 'undefined') return defaultState;
    return window.matchMedia(queryString).matches;
  }, [defaultState]);
  
  // Update state on window resize
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    
    const mediaQuery = window.matchMedia(query);
    
    // Set initial value
    setMatches(mediaQuery.matches);
    
    // Create event listener
    const listener = (event) => {
      setMatches(event.matches);
    };
    
    // Add event listener for modern browsers
    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', listener);
      return () => mediaQuery.removeEventListener('change', listener);
    } 
    // Fallback for older browsers
    else {
      mediaQuery.addListener(listener);
      return () => mediaQuery.removeListener(listener);
    }
  }, [query, getMatches]);
  
  return matches;
};

export default useMediaQuery;

// Common media query presets
export const useIsMobile = () => useMediaQuery('(max-width: 767px)');
export const useIsTablet = () => useMediaQuery('(min-width: 768px) and (max-width: 1023px)');
export const useIsDesktop = () => useMediaQuery('(min-width: 1024px)');
export const useIsLargeDesktop = () => useMediaQuery('(min-width: 1280px)');
export const useIsPortrait = () => useMediaQuery('(orientation: portrait)');
export const useIsLandscape = () => useMediaQuery('(orientation: landscape)');

// Common breakpoint helpers
export const useBreakpoint = () => {
  const isMobile = useIsMobile();
  const isTablet = useIsTablet();
  const isDesktop = useIsDesktop();
  const isLargeDesktop = useIsLargeDesktop();
  
  if (isMobile) return 'mobile';
  if (isTablet) return 'tablet';
  if (isDesktop) return 'desktop';
  if (isLargeDesktop) return 'largeDesktop';
  
  return 'unknown';
};

// Example usage:
/*
const MyComponent = () => {
  const isMobile = useIsMobile();
  const isTablet = useIsTablet();
  const isDesktop = useIsDesktop();
  const breakpoint = useBreakpoint();
  
  return (
    <div>
      <p>Current breakpoint: {breakpoint}</p>
      <p>Is mobile: {isMobile ? 'Yes' : 'No'}</p>
      <p>Is tablet: {isTablet ? 'Yes' : 'No'}</p>
      <p>Is desktop: {isDesktop ? 'Yes' : 'No'}</p>
      
      {isMobile ? (
        <MobileView />
      ) : isTablet ? (
        <TableView />
      ) : (
        <DesktopView />
      )}
    </div>
  );
};

// With custom media query
const MyResponsiveComponent = () => {
  const isSmallScreen = useMediaQuery('(max-width: 600px)');
  
  return (
    <div>
      {isSmallScreen ? (
        <MobileNavigation />
      ) : (
        <DesktopNavigation />
      )}
    </div>
  );
};

// With SSR support
const MySSRComponent = () => {
  // Default to false on server, will update on client
  const isMobile = useMediaQuery('(max-width: 767px)', false);
  
  if (isMobile === false) {
    // Server-side render or first client render
    return <LoadingSpinner />;
  }
  
  return isMobile ? <MobileView /> : <DesktopView />;
};
*/

// Usage with CSS-in-JS
/*
const MyStyledComponent = styled.div`
  padding: 1rem;
  
  @media (min-width: 768px) {
    padding: 2rem;
  }
  
  @media (min-width: 1024px) {
    padding: 3rem;
  }
`;

// Or with dynamic styles based on breakpoint
const MyDynamicComponent = () => {
  const breakpoint = useBreakpoint();
  
  const styles = {
    padding: '1rem',
    ...(breakpoint === 'tablet' && {
      padding: '2rem',
      fontSize: '1.2rem',
    }),
    ...(breakpoint === 'desktop' && {
      padding: '3rem',
      fontSize: '1.4rem',
    }),
  };
  
  return <div style={styles}>Responsive content</div>;
};
*/
