import React from 'react';

const InboxHeader = ({
  selectedEmailAddress,
  onCopyToClipboard,
  onRefresh,
  isRefreshing,
  unreadCount = 0,
  totalCount = 0,
  searchQuery = '',
  onSearchChange,
  filter = 'all',
  onFilterChange
}) => {
  return (
    <div className="border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
      <div className="px-4 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <h2 className="text-lg font-medium text-gray-900 dark:text-gray-100 truncate max-w-xs">
            {selectedEmailAddress}
          </h2>
          <button
            onClick={() => onCopyToClipboard(selectedEmailAddress)}
            className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700"
            title="Copy email address"
          >
            <ion-icon name="copy-outline" class="text-sm"></ion-icon>
          </button>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {unreadCount} of {totalCount}
          </span>
          <button
            onClick={onRefresh}
            disabled={isRefreshing}
            className={`p-1.5 rounded-md ${isRefreshing ? 'text-teal-500' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'} hover:bg-gray-100 dark:hover:bg-gray-700`}
            title="Refresh"
          >
            <ion-icon name="refresh-outline" class={`text-lg ${isRefreshing ? 'animate-spin' : ''}`}></ion-icon>
          </button>
        </div>
      </div>
      
      <div className="px-4 pb-2 flex items-center space-x-2">
        <div className="relative flex-1 max-w-md">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <ion-icon name="search-outline" class="text-gray-400"></ion-icon>
          </div>
          <input
            type="text"
            placeholder="Search messages..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="block w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md leading-5 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 sm:text-sm"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange('')}
              className="absolute inset-y-0 right-0 pr-3 flex items-center"
            >
              <ion-icon name="close-circle" class="text-gray-400 hover:text-gray-500"></ion-icon>
            </button>
          )}
        </div>
        
        <div className="flex-shrink-0">
          <select
            value={filter}
            onChange={(e) => onFilterChange(e.target.value)}
            className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 sm:text-sm rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          >
            <option value="all">All messages</option>
            <option value="unread">Unread</option>
            <option value="read">Read</option>
            <option value="flagged">Flagged</option>
          </select>
        </div>
      </div>
      
      <div className="border-t border-gray-200 dark:border-gray-700">
        <div className="px-4 flex -mb-px space-x-4">
          <button
            onClick={() => onFilterChange('all')}
            className={`px-3 py-3 text-sm font-medium border-b-2 ${filter === 'all' ? 'border-teal-500 text-teal-600 dark:text-teal-400' : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:border-gray-300 dark:hover:border-gray-600'}`}
          >
            All
          </button>
          <button
            onClick={() => onFilterChange('unread')}
            className={`px-3 py-3 text-sm font-medium border-b-2 ${filter === 'unread' ? 'border-teal-500 text-teal-600 dark:text-teal-400' : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:border-gray-300 dark:hover:border-gray-600'}`}
          >
            Unread
            {unreadCount > 0 && (
              <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-teal-100 dark:bg-teal-900/50 text-teal-800 dark:text-teal-200">
                {unreadCount}
              </span>
            )}
          </button>
          <button
            onClick={() => onFilterChange('flagged')}
            className={`px-3 py-3 text-sm font-medium border-b-2 ${filter === 'flagged' ? 'border-teal-500 text-teal-600 dark:text-teal-400' : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:border-gray-300 dark:hover:border-gray-600'}`}
          >
            Flagged
          </button>
        </div>
      </div>
    </div>
  );
};

export default InboxHeader;
