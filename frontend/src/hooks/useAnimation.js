import { useState, useEffect, useRef, useCallback } from 'react';
import { animate, motion, useAnimation, useInView } from 'framer-motion';

/**
 * Custom hook for handling animations and transitions
 * @param {Object} options - Animation options
 * @param {Object} options.initial - Initial animation state (default: { opacity: 0 })
 * @param {Object} options.animate - Target animation state (default: { opacity: 1 })
 * @param {Object} options.exit - Exit animation state (default: { opacity: 0 })
 * @param {number} options.duration - Animation duration in seconds (default: 0.3)
 * @param {string} options.ease - Easing function (default: 'easeInOut')
 * @param {number} options.delay - Delay before animation starts in seconds (default: 0)
 * @param {boolean} options.triggerOnce - Whether to trigger animation only once (default: false)
 * @param {number} options.threshold - Viewport threshold for inView (default: 0.1)
 * @returns {Object} Animation controls and ref
 */
const useAnimation = ({
  initial = { opacity: 0 },
  animate: animateTo = { opacity: 1 },
  exit = { opacity: 0 },
  duration = 0.3,
  ease = 'easeInOut',
  delay = 0,
  triggerOnce = false,
  threshold = 0.1,
} = {}) => {
  const controls = useAnimation();
  const ref = useRef(null);
  const isInView = useInView(ref, { once: triggerOnce, amount: threshold });
  const [hasAnimated, setHasAnimated] = useState(false);
  
  // Animation variants
  const variants = {
    initial,
    animate: {
      ...animateTo,
      transition: {
        duration,
        ease,
        delay,
      },
    },
    exit: {
      ...exit,
      transition: {
        duration,
        ease,
      },
    },
  };
  
  // Start animation when in view
  useEffect(() => {
    if (isInView && !hasAnimated) {
      controls.start('animate');
      setHasAnimated(true);
    }
  }, [controls, isInView, hasAnimated]);
  
  // Manual animation control
  const start = useCallback(async (customVariant) => {
    await controls.start(customVariant || 'animate');
  }, [controls]);
  
  const reset = useCallback(async () => {
    await controls.start('initial');
  }, [controls]);
  
  const exitAnimation = useCallback(async () => {
    await controls.start('exit');
  }, [controls]);
  
  // Spring animation
  const spring = useCallback((to, from, config = {}) => {
    return {
      from,
      to,
      config: {
        mass: 1,
        tension: 170,
        friction: 26,
        velocity: 0,
        ...config,
      },
    };
  }, []);
  
  // Fade in/out
  const fade = useCallback((opacity = 1, config = {}) => {
    return {
      opacity,
      transition: {
        duration: config.duration || duration,
        ease: config.ease || ease,
        delay: config.delay || 0,
      },
    };
  }, [duration, ease]);
  
  // Slide in/out
  const slide = useCallback((direction = 'up', distance = 20, config = {}) => {
    const directions = {
      up: { y: distance },
      down: { y: -distance },
      left: { x: distance },
      right: { x: -distance },
    };
    
    return {
      ...directions[direction] || directions.up,
      opacity: 0,
      transition: {
        duration: config.duration || duration,
        ease: config.ease || ease,
        delay: config.delay || 0,
      },
    };
  }, [duration, ease]);
  
  // Stagger children animations
  const staggerContainer = useCallback((config = {}) => {
    return {
      hidden: { opacity: 0 },
      show: {
        opacity: 1,
        transition: {
          staggerChildren: config.staggerChildren || 0.1,
          delayChildren: config.delayChildren || 0,
        },
      },
    };
  }, []);
  
  // Animate single value over time
  const useAnimatedValue = (from, to, config = {}) => {
    const [value, setValue] = useState(from);
    
    useEffect(() => {
      const animation = animate(from, to, {
        duration: config.duration || duration,
        ease: config.ease || ease,
        onUpdate: (latest) => setValue(latest),
      });
      
      return () => animation.stop();
    }, [from, to, config.duration, config.ease, duration, ease]);
    
    return value;
  };
  
  return {
    // Refs and controls
    ref,
    controls,
    variants,
    initial: 'initial',
    animate: controls,
    exit: 'exit',
    
    // Animation methods
    start,
    reset,
    exit: exitAnimation,
    isInView,
    
    // Animation helpers
    spring,
    fade,
    slide,
    stagger: staggerContainer,
    useAnimatedValue,
    
    // For use with Framer Motion
    motionProps: {
      ref,
      initial: 'initial',
      animate: controls,
      exit: 'exit',
      variants,
    },
  };
};

export default useAnimation;

// Predefined animations
export const fadeIn = (delay = 0) => ({
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  transition: { duration: 0.5, delay },
});

export const slideIn = (direction = 'up', delay = 0) => {
  const directions = {
    up: { y: 20 },
    down: { y: -20 },
    left: { x: 20 },
    right: { x: -20 },
  };
  
  return {
    initial: { ...directions[direction] || directions.up, opacity: 0 },
    animate: { x: 0, y: 0, opacity: 1 },
    transition: { duration: 0.5, delay },
  };
};

export const scaleIn = (scale = 0.95, delay = 0) => ({
  initial: { scale, opacity: 0 },
  animate: { scale: 1, opacity: 1 },
  transition: { duration: 0.5, delay },
});

// Example usage:
/*
// Basic usage
const AnimatedBox = () => {
  const { ref, controls, motionProps } = useAnimation({
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    duration: 0.5,
    delay: 0.2,
  });
  
  return (
    <motion.div
      ref={ref}
      initial="initial"
      animate={controls}
      variants={motionProps.variants}
      className="box"
    >
      Animated Content
    </motion.div>
  );
};

// With viewport detection
const ScrollReveal = () => {
  const { ref, motionProps } = useAnimation({
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    triggerOnce: true,
  });
  
  return (
    <motion.div
      ref={ref}
      initial="initial"
      animate={motionProps.animate}
      variants={motionProps.variants}
      className="reveal"
    >
      Content that animates when scrolled into view
    </motion.div>
  );
};

// With manual control
const ToggleAnimation = () => {
  const [isOn, setIsOn] = useState(false);
  const { ref, start, reset } = useAnimation({
    initial: { x: 0 },
    animate: { x: 100 },
  });
  
  const toggle = () => {
    if (isOn) {
      reset();
    } else {
      start();
    }
    setIsOn(!isOn);
  };
  
  return (
    <div>
      <motion.div
        ref={ref}
        style={{ width: 50, height: 50, background: 'blue' }}
      />
      <button onClick={toggle}>
        {isOn ? 'Reset' : 'Animate'}
      </button>
    </div>
  );
};

// With predefined animations
const FadeInBox = () => {
  const { motionProps } = useAnimation(fadeIn(0.2));
  
  return (
    <motion.div {...motionProps} className="fade-in">
      This will fade in
    </motion.div>
  );
};
*/

// With staggered children
/*
const StaggeredList = () => {
  const { motionProps } = useAnimation({
    ...staggerContainer(),
    initial: 'hidden',
    animate: 'show',
  });
  
  const items = ['Item 1', 'Item 2', 'Item 3'];
  
  return (
    <motion.ul {...motionProps}>
      {items.map((item, index) => (
        <motion.li
          key={index}
          variants={{
            hidden: { opacity: 0, y: 20 },
            show: { opacity: 1, y: 0 },
          }}
        >
          {item}
        </motion.li>
      ))}
    </motion.ul>
  );
};
*/

// With animated value
/*
const AnimatedCounter = ({ to = 100, duration = 2 }) => {
  const count = useAnimatedValue(0, to, { duration });
  return <div>{Math.round(count)}</div>;
};
*/
