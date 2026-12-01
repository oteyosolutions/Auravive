import React from 'react';
import {
  SparklesIcon,
  UserCircleIcon,
  CalendarIcon,
} from '@heroicons/react/24/outline';
import { formatDistanceToNow } from 'date-fns';
import CrisisHelp from './CrisisHelp';

const ChatMessage = ({
  message,
  user,
  onBookPsychologist,
  onSuggestionClick,
}) => {
  const isUser = message.role === 'user';
  const isWelcome = message.isWelcome;
  const isSafety = !isUser && message.safety_response === true;

  const formatTime = (timestamp) => {
    if (!timestamp) return '';

    try {
      const date = new Date(timestamp);

      if (Number.isNaN(date.getTime())) {
        return '';
      }

      return formatDistanceToNow(date, { addSuffix: true });
    } catch {
      return '';
    }
  };

  const showBookingButton =
    !isUser && message.needs_psychologist === true;

  const suggestions = Array.isArray(message.suggestions)
    ? message.suggestions
    : [];

  let bubbleStyle = 'bg-gray-100 text-gray-900';

  if (isUser) {
    bubbleStyle =
      'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white';
  } else if (isSafety) {
    bubbleStyle = 'bg-red-50 text-gray-900 border border-red-200';
  } else if (isWelcome) {
    bubbleStyle =
      'bg-gradient-to-r from-purple-100 to-indigo-100 text-gray-900 border border-purple-200';
  }

  return (
    <div
      className={`flex items-start space-x-3 ${
        isUser ? 'flex-row-reverse space-x-reverse' : ''
      }`}
    >
      {/* Avatar */}
      <div className="flex-shrink-0">
        {isUser ? (
          <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center">
            {user?.profile_picture ? (
              <img
                src={user.profile_picture}
                alt={user?.first_name || 'You'}
                className="w-8 h-8 rounded-full object-cover"
              />
            ) : (
              <UserCircleIcon className="w-6 h-6 text-indigo-600" />
            )}
          </div>
        ) : (
          <div className="w-8 h-8 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 flex items-center justify-center shadow-sm">
            <SparklesIcon className="w-5 h-5 text-white" />
          </div>
        )}
      </div>

      {/* Message Content */}
      <div className={`max-w-[85%] sm:max-w-[80%] min-w-0 ${isUser ? 'order-first' : ''}`}>
        {!isUser && (
          <p className="text-xs font-medium text-gray-500 mb-1 ml-1">
            AI Companion
          </p>
        )}

        {/* Message Bubble */}
        <div className={`rounded-2xl px-4 py-3 ${bubbleStyle}`}>
          <div className="whitespace-pre-wrap break-words text-sm leading-relaxed">
            {message.content}
          </div>
        </div>

        {/* Tappable crisis numbers on safety replies */}
        {isSafety && <CrisisHelp resources={message.crisis_resources} />}

        {/* Booking Button */}
        {showBookingButton && (
          <div className="mt-2">
            <button
              type="button"
              onClick={onBookPsychologist}
              className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg text-sm hover:from-indigo-700 hover:to-purple-700 transition-colors flex items-center space-x-2 shadow-sm"
            >
              <CalendarIcon className="w-4 h-4" />
              <span>View Available Sessions</span>
            </button>
          </div>
        )}

        {/* Interactive Suggestions */}
        {!isUser && suggestions.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {suggestions.map((suggestion, index) => (
              <button
                key={`${suggestion}-${index}`}
                type="button"
                onClick={() => onSuggestionClick?.(suggestion)}
                className="px-3 py-1.5 bg-white border border-gray-200 text-gray-700 text-xs rounded-full hover:border-indigo-300 hover:bg-indigo-50 transition-colors shadow-sm"
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}

        {/* Timestamp */}
        <p
          className={`text-xs text-gray-500 mt-1 ${
            isUser ? 'text-right' : ''
          }`}
        >
          {formatTime(message.timestamp)}
        </p>
      </div>
    </div>
  );
};

export default ChatMessage;