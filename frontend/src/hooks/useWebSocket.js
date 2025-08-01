import { useState, useEffect, useRef, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';

/**
 * Custom hook for managing WebSocket connections
 * @param {string} url - WebSocket server URL
 * @param {Object} options - Configuration options
 */
const useWebSocket = (url, {
  autoConnect = true,
  reconnect = true,
  maxReconnectAttempts = 5,
  reconnectInterval = 3000,
  onOpen,
  onClose,
  onError,
  onMessage,
} = {}) => {
  const [isConnected, setIsConnected] = useState(false);
  const [reconnectAttempts, setReconnectAttempts] = useState(0);
  const [lastMessage, setLastMessage] = useState(null);
  const [error, setError] = useState(null);
  
  const ws = useRef(null);
  const reconnectTimer = useRef(null);
  const messageHandlers = useRef(new Map());
  const isMounted = useRef(true);

  // Cleanup
  useEffect(() => {
    return () => {
      isMounted.current = false;
      disconnect();
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
    };
  }, []);

  // Connect to WebSocket
  const connect = useCallback(() => {
    if (ws.current) disconnect();

    try {
      ws.current = new WebSocket(url);
      
      ws.current.onopen = (event) => {
        if (!isMounted.current) return;
        setIsConnected(true);
        setReconnectAttempts(0);
        if (onOpen) onOpen(event);
      };
      
      ws.current.onclose = (event) => {
        if (!isMounted.current) return;
        setIsConnected(false);
        if (onClose) onClose(event);
        
        if (reconnect && reconnectAttempts < maxReconnectAttempts) {
          reconnectTimer.current = setTimeout(() => {
            if (isMounted.current) {
              setReconnectAttempts(prev => prev + 1);
              connect();
            }
          }, reconnectInterval);
        }
      };
      
      ws.current.onerror = (error) => {
        if (!isMounted.current) return;
        setError(error);
        if (onError) onError(error);
      };
      
      ws.current.onmessage = (event) => {
        if (!isMounted.current) return;
        
        let data;
        try {
          data = JSON.parse(event.data);
          setLastMessage({ data, timestamp: new Date() });
        } catch (err) {
          console.error('Error parsing message:', err);
          return;
        }
        
        if (onMessage) onMessage(data, event);
        
        // Call specific handlers
        if (data?.type) {
          const handlers = messageHandlers.current.get(data.type) || [];
          handlers.forEach(handler => handler(data, event));
        }
      };
      
    } catch (err) {
      console.error('WebSocket error:', err);
      setError(err);
      if (onError) onError(err);
    }
  }, [url, reconnect, maxReconnectAttempts, reconnectInterval, onOpen, onClose, onError, onMessage]);

  // Disconnect WebSocket
  const disconnect = useCallback((code = 1000, reason = '') => {
    if (ws.current) {
      ws.current.close(code, reason);
      ws.current = null;
    }
    if (reconnectTimer.current) {
      clearTimeout(reconnectTimer.current);
      reconnectTimer.current = null;
    }
    setIsConnected(false);
  }, []);

  // Send message
  const sendMessage = useCallback((data) => {
    if (!ws.current || ws.current.readyState !== WebSocket.OPEN) {
      console.error('WebSocket is not connected');
      return false;
    }
    
    try {
      const message = typeof data === 'string' ? data : JSON.stringify(data);
      ws.current.send(message);
      return true;
    } catch (err) {
      console.error('Error sending message:', err);
      setError(err);
      return false;
    }
  }, []);

  // Subscribe to message type
  const subscribe = useCallback((messageType, handler) => {
    if (typeof messageType !== 'string' || typeof handler !== 'function') {
      console.error('Invalid subscription parameters');
      return () => {};
    }
    
    const id = uuidv4();
    const handlers = messageHandlers.current.get(messageType) || [];
    messageHandlers.current.set(messageType, [...handlers, { id, handler }]);
    
    return () => {
      const currentHandlers = messageHandlers.current.get(messageType) || [];
      messageHandlers.current.set(
        messageType, 
        currentHandlers.filter(h => h.id !== id)
      );
    };
  }, []);

  // Auto-connect
  useEffect(() => {
    if (autoConnect) connect();
    return () => disconnect();
  }, [autoConnect, connect, disconnect]);

  return {
    isConnected,
    lastMessage,
    error,
    reconnectAttempts,
    connect,
    disconnect,
    sendMessage,
    subscribe,
  };
};

export default useWebSocket;
