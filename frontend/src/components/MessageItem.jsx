import React, { useState } from 'react';
import { formatDistanceToNow, parseISO } from 'date-fns';

const MessageItem = ({
  message,
  isSelected = false,
  onSelect,
  onMarkAsRead,
  onMarkAsUnread,
  onDelete
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  
  const handleCheckboxChange = (e) => {
    e.stopPropagation();
    // Toggle read status
    if (message.isRead) {
      onMarkAsUnread?.(message.id);
    } else {
      onMarkAsRead?.(message.id);
    }
  };
  
  const handleStarClick = (e) => {
    e.stopPropagation();
    // Toggle star/flag status
    // This would be handled by the parent component
  };
  
  const handleDeleteClick = (e) => {
    e.stopPropagation();
    onDelete?.(message.id);
  };
  
  const handleMenuToggle = (e) => {
    e.stopPropagation();
    setIsMenuOpen(prev => !prev);
  };
  
  const handleItemClick = () => {
    onSelect?.(message);
    // Mark as read when clicked
    if (!message.isRead) {
      onMarkAsRead?.(message.id);
    }
  };
  
  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = typeof dateString === 'string' ? parseISO(dateString) : dateString;
    return formatDistanceToNow(date, { addSuffix: true });
  };
  
  const senderName = message.from?.name || message.from?.email?.split('@')[0] || 'Unknown';
  const senderEmail = message.from?.email || 'unknown@example.com';
  const hasAttachments = message.attachments && message.attachments.length > 0;
  
  return (
    <div 
      className={`relative flex items-start px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer ${isSelected ? 'bg-gray-100 dark:bg-gray-700' : ''} ${!message.isRead ? 'bg-blue-50 dark:bg-blue-900/20' : ''}`}
      onClick={handleItemClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        if (isMenuOpen) setIsMenuOpen(false);
      }}
    >
      <div className="flex items-center h-5 mr-3 mt-1">
        <input
          type="checkbox"
          checked={message.isRead}
          onChange={handleCheckboxChange}
          onClick={(e) => e.stopPropagation()}
          className="h-4 w-4 text-teal-600 focus:ring-teal-500 border-gray-300 dark:border-gray-600 rounded dark:bg-gray-700"
        />
      </div>
      
      <div className="flex-shrink-0 pt-0.5">
        <button 
          onClick={handleStarClick}
          className="text-gray-400 hover:text-yellow-400"
          title={message.isFlagged ? 'Unflag' : 'Flag'}
        >
          <ion-icon 
            name={message.isFlagged ? 'star' : 'star-outline'} 
            class={`text-lg ${message.isFlagged ? 'text-yellow-400' : ''}`}
          ></ion-icon>
        </button>
      </div>
      
      <div className="ml-3 flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <p className={`text-sm font-medium ${!message.isRead ? 'text-gray-900 dark:text-white' : 'text-gray-600 dark:text-gray-300'}`}>
              {senderName}
              <span className="ml-1 text-xs text-gray-500 dark:text-gray-400">
                &lt;{senderEmail}&gt;
              </span>
            </p>
            {hasAttachments && (
              <span className="ml-2 text-gray-400">
                <ion-icon name="attach-outline"></ion-icon>
              </span>
            )}
          </div>
          <div className="flex items-center">
            <span className={`text-xs ${!message.isRead ? 'text-gray-900 dark:text-gray-100 font-medium' : 'text-gray-500 dark:text-gray-400'}`}>
              {formatDate(message.date || message.createdAt)}
            </span>
            
            {(isHovered || isMenuOpen) && (
              <div className="relative ml-2">
                <button
                  onClick={handleMenuToggle}
                  className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-full hover:bg-gray-200 dark:hover:bg-gray-600"
                >
                  <ion-icon name="ellipsis-vertical"></ion-icon>
                </button>
                
                {isMenuOpen && (
                  <div className="absolute right-0 mt-1 w-48 rounded-md shadow-lg bg-white dark:bg-gray-800 ring-1 ring-black ring-opacity-5 z-10">
                    <div className="py-1">
                      {!message.isRead ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onMarkAsRead?.(message.id);
                            setIsMenuOpen(false);
                          }}
                          className="block w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700"
                        >
                          Mark as read
                        </button>
                      ) : (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onMarkAsUnread?.(message.id);
                            setIsMenuOpen(false);
                          }}
                          className="block w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700"
                        >
                          Mark as unread
                        </button>
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          // Toggle flag
                          setIsMenuOpen(false);
                        }}
                        className="block w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700"
                      >
                        {message.isFlagged ? 'Remove flag' : 'Flag'}
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteClick(e);
                          setIsMenuOpen(false);
                        }}
                        className="block w-full text-left px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-gray-100 dark:hover:bg-gray-700"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        
        <h3 className={`mt-1 text-sm ${!message.isRead ? 'text-gray-900 dark:text-white font-medium' : 'text-gray-600 dark:text-gray-300'}`}>
          {message.subject || '(No subject)'}
        </h3>
        
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 truncate">
          {message.snippet || message.preview || 'No preview available'}
        </p>
        
        {message.labels && message.labels.length > 0 && (
          <div className="mt-1 flex flex-wrap gap-1">
            {message.labels.map((label) => (
              <span 
                key={label} 
                className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200"
              >
                {label}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MessageItem;
