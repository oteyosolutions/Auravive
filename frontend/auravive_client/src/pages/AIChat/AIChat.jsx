import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../../hooks/useAuth';
import aiService from '../../services/aiService';
import toast from 'react-hot-toast';
import {
  PaperAirplaneIcon,
  SparklesIcon,
  ArrowPathIcon,
  PlusCircleIcon,
  XMarkIcon,
  CalendarIcon,
  HeartIcon,
} from '@heroicons/react/24/outline';
import ChatMessage from './components/ChatMessage';
import SessionList from './components/SessionList';
import BookingModal from './components/BookingModal';

const WELCOME_MESSAGE = {
  id: 'welcome',
  role: 'assistant',
  content:
    "Hello! I'm your Auravive AI Companion. I'm here to listen and support you on your wellness journey. How are you feeling today?",
  timestamp: new Date().toISOString(),
  isWelcome: true,
};

const AIChat = () => {
  const { user } = useAuth();

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sessions, setSessions] = useState([]);
  const [currentSession, setCurrentSession] = useState(null);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [showPsychologistSuggestion, setShowPsychologistSuggestion] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [bookingContext, setBookingContext] = useState(null);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const messageRequestRef = useRef(0);

  // Create a conversation.
  const createNewSession = useCallback(async () => {
    try {
      const data = await aiService.createSession();

      if (!data?.id) {
        throw new Error('The server did not return a valid conversation.');
      }

      setSessions((previous) => [
        data,
        ...previous.filter((session) => session.id !== data.id),
      ]);

      setCurrentSession(data);
      setMessages([WELCOME_MESSAGE]);
      setShowPsychologistSuggestion(false);
      setBookingContext(null);

      return data;
    } catch (error) {
      console.error('Failed to create session:', error);
      toast.error(
        error.response?.data?.detail ||
        'Failed to create a new conversation.'
      );
      return null;
    }
  }, []);

  // Load the user's saved conversations.
  const fetchSessions = useCallback(async () => {
    try {
      const data = await aiService.getSessions();

      const sessionList = Array.isArray(data)
        ? data
        : Array.isArray(data?.results)
          ? data.results
          : [];

      setSessions(sessionList);

      if (sessionList.length > 0) {
        setCurrentSession(sessionList[0]);
      } else {
        await createNewSession();
      }
    } catch (error) {
      console.error('Failed to fetch sessions:', error);
      toast.error(
        error.response?.data?.detail ||
        'Could not load your conversations.'
      );
    }
  }, [createNewSession]);

  // Load messages belonging to a conversation.
  const fetchMessages = useCallback(async (sessionId, isActive = () => true) => {
    const requestId = ++messageRequestRef.current;

    setLoading(true);

    try {
      const data = await aiService.getSessionMessages(sessionId);

      const messageList = Array.isArray(data)
        ? data
        : Array.isArray(data?.results)
          ? data.results
          : [];

      if (
        isActive() &&
        requestId === messageRequestRef.current
      ) {
        setMessages(
          messageList.length > 0 ? messageList : [WELCOME_MESSAGE]
        );
      }
    } catch (error) {
      console.error('Failed to fetch messages:', error);

      if (
        isActive() &&
        requestId === messageRequestRef.current
      ) {
        toast.error('Could not load conversation messages.');
        setMessages([]);
      }
    } finally {
      if (
        isActive() &&
        requestId === messageRequestRef.current
      ) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  useEffect(() => {
    if (!currentSession?.id) {
      setMessages([]);
      return undefined;
    }

    let active = true;

    fetchMessages(currentSession.id, () => active);

    return () => {
      active = false;
    };
  }, [currentSession?.id, fetchMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const sendMessage = async () => {
    const messageText = input.trim();

    if (!messageText || sending) return;

    const userMessage = {
      id: `temporary-${Date.now()}`,
      role: 'user',
      content: messageText,
      timestamp: new Date().toISOString(),
    };

    setMessages((previous) => [...previous, userMessage]);
    setInput('');
    setSending(true);
    setIsTyping(true);

    try {
      let activeSession = currentSession;

      if (!activeSession?.id) {
        activeSession = await createNewSession();
      }

      if (!activeSession?.id) {
        throw new Error('Could not create a conversation.');
      }

      const response = await aiService.sendMessage(
        messageText,
        activeSession.id
      );

      const assistantMessage = {
        id: response?.id || `assistant-${Date.now()}`,
        role: 'assistant',
        content:
          response?.message ||
          'I am sorry, I could not generate a response.',
        timestamp: response?.timestamp || new Date().toISOString(),
        suggestions: response?.suggestions || [],
        needs_psychologist: response?.needs_psychologist === true,
        booking_context: response?.booking_context || null,
      };

      setMessages((previous) => [...previous, assistantMessage]);

      if (response?.needs_psychologist === true) {
        setBookingContext(response.booking_context || null);
        setShowPsychologistSuggestion(true);
      }
    } catch (error) {
      console.error('Failed to send message:', error);

      setMessages((previous) =>
        previous.filter((message) => message.id !== userMessage.id)
      );

      const errorMessage =
        error.response?.data?.error ||
        error.response?.data?.detail ||
        error.message ||
        'Failed to send your message. Please try again.';

      toast.error(errorMessage);
    } finally {
      setIsTyping(false);
      setSending(false);
    }
  };

  const handleKeyPress = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  };

  const handleBookPsychologist = () => {
    setShowBookingModal(true);
    setShowPsychologistSuggestion(false);
  };

  const handleSuggestionClick = (suggestion) => {
    setInput(suggestion);
    inputRef.current?.focus();
  };

  const handleQuickAction = (action) => {
    const quickMessages = {
      'How are you feeling?':
        "I'm feeling a bit anxious today. Can you help me?",
      'I need support':
        "I've been feeling overwhelmed lately and need someone to talk to.",
      'Track my mood':
        "I want to track how I'm feeling today.",
      'Find resources':
        'Can you recommend some resources for anxiety?',
      'Book counseling':
        'I think I need professional counseling. Can you help me?',
    };

    setInput(quickMessages[action] || action);
    inputRef.current?.focus();
  };

  const handleDeleteSession = async (id) => {
    try {
      await aiService.deleteSession(id);

      const remaining = sessions.filter(
        (session) => session.id !== id
      );

      setSessions(remaining);

      if (currentSession?.id === id) {
        setCurrentSession(null);
        setMessages([]);

        if (remaining.length > 0) {
          setCurrentSession(remaining[0]);
        } else {
          await createNewSession();
        }
      }

      toast.success('Conversation deleted.');
    } catch (error) {
      console.error('Failed to delete conversation:', error);

      toast.error(
        error.response?.data?.detail ||
        'Failed to delete conversation.'
      );
    }
  };

  const renderTypingIndicator = () => {
    if (!isTyping) return null;

    return (
      <div className="flex items-start space-x-3">
        <div className="flex-shrink-0">
          <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center">
            <SparklesIcon className="w-5 h-5 text-purple-600" />
          </div>
        </div>

        <div className="bg-gray-100 rounded-2xl px-4 py-3">
          <div className="flex space-x-1">
            <div
              className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
              style={{ animationDelay: '0ms' }}
            />
            <div
              className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
              style={{ animationDelay: '150ms' }}
            />
            <div
              className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
              style={{ animationDelay: '300ms' }}
            />
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto h-[calc(100vh-6rem)]">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 h-full flex overflow-hidden">

        {/* Session Sidebar */}
        <div className="w-72 border-r border-gray-200 flex flex-col bg-gray-50">
          <div className="p-4 border-b border-gray-200">
            <button
              type="button"
              onClick={createNewSession}
              disabled={sending}
              className="w-full flex items-center justify-center space-x-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50"
            >
              <PlusCircleIcon className="w-5 h-5" />
              <span>New Chat</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            <SessionList
              sessions={sessions}
              currentSession={currentSession}
              onSelect={setCurrentSession}
              onDelete={handleDeleteSession}
            />
          </div>
        </div>

        {/* Chat Area */}
        <div className="flex-1 flex flex-col min-w-0">

          {/* Chat Header */}
          <div className="p-4 border-b border-gray-200 flex items-center justify-between bg-white rounded-tr-2xl">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 flex items-center justify-center">
                <SparklesIcon className="w-6 h-6 text-white" />
              </div>

              <div>
                <h2 className="font-semibold text-gray-900">
                  AI Companion
                </h2>
                <p className="text-xs text-gray-500">
                  Emotional wellness support
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <div className="p-2 text-gray-400">
                <HeartIcon className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
            {loading ? (
              <div className="flex items-center justify-center h-full">
                <ArrowPathIcon className="w-8 h-8 text-indigo-600 animate-spin" />
              </div>
            ) : messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center">
                <div className="w-20 h-20 rounded-full bg-gradient-to-r from-indigo-100 to-purple-100 flex items-center justify-center mb-4">
                  <SparklesIcon className="w-10 h-10 text-indigo-600" />
                </div>

                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  How can I help you today?
                </h3>

                <p className="text-gray-500 max-w-md">
                  Share your thoughts, feelings, or concerns. I am here to
                  listen and support you.
                </p>

                <div className="mt-6 flex flex-wrap gap-2 justify-center">
                  {[
                    'How are you feeling?',
                    'I need support',
                    'Track my mood',
                    'Find resources',
                    'Book counseling',
                  ].map((action) => (
                    <button
                      key={action}
                      type="button"
                      onClick={() => handleQuickAction(action)}
                      className="px-3 py-2 bg-white border border-gray-200 rounded-full text-sm hover:border-indigo-300 hover:bg-indigo-50 transition-colors"
                    >
                      {action}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {messages.map((message, index) => (
  <ChatMessage
    key={
      message.id !== undefined &&
      message.id !== null &&
      String(message.id).trim() !== ''
        ? `message-${message.id}`
        : `message-fallback-${index}`
    }
                    message={message}
                    user={user}
                    onBookPsychologist={handleBookPsychologist}
                    onSuggestionClick={handleSuggestionClick}
                  />
                ))}

                {renderTypingIndicator()}
              </>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Professional Support Suggestion */}
          {showPsychologistSuggestion && (
            <div className="mx-4 mb-2 bg-gradient-to-r from-purple-50 to-indigo-50 rounded-lg p-4 border border-purple-200">
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-3">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-r from-purple-500 to-indigo-500 flex items-center justify-center flex-shrink-0">
                    <HeartIcon className="w-6 h-6 text-white" />
                  </div>

                  <div>
                    <h4 className="font-semibold text-gray-900">
                      Professional Support Available
                    </h4>

                    <p className="text-sm text-gray-600 mt-1">
                      Speaking with a mental health professional may be
                      helpful. You can review available providers and
                      request a session.
                    </p>

                    {bookingContext && (
                      <div className="mt-2 text-xs text-gray-500 bg-white/50 rounded p-2">
                        {bookingContext}
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowPsychologistSuggestion(false)}
                  className="text-gray-400 hover:text-gray-600"
                  aria-label="Dismiss suggestion"
                >
                  <XMarkIcon className="w-5 h-5" />
                </button>
              </div>

              <div className="mt-3 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleBookPsychologist}
                  className="px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg text-sm hover:from-indigo-700 hover:to-purple-700 transition-colors flex items-center space-x-2"
                >
                  <CalendarIcon className="w-4 h-4" />
                  <span>View Available Sessions</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowPsychologistSuggestion(false)}
                  className="px-5 py-2.5 text-gray-600 hover:bg-gray-100 rounded-lg text-sm transition-colors"
                >
                  Maybe Later
                </button>
              </div>
            </div>
          )}

          {/* Input Area */}
          <div className="p-4 border-t border-gray-200 bg-white rounded-b-2xl">
            <div className="flex items-end space-x-2">
              <div className="flex-1 relative">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={handleKeyPress}
                  placeholder="Type your message..."
                  rows={1}
                  maxLength={4000}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
                  style={{ minHeight: '52px', maxHeight: '150px' }}
                  disabled={sending}
                />

                <div className="absolute bottom-2 right-2 text-xs text-gray-400">
                  {input.length > 0 && `${input.length}/4000`}
                </div>
              </div>

              <button
                type="button"
                onClick={sendMessage}
                disabled={!input.trim() || sending}
                aria-label="Send message"
                className="p-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg hover:from-indigo-700 hover:to-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
              >
                <PaperAirplaneIcon className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-gray-400 mt-2 text-center">
              AI support is not a substitute for professional or emergency care.
            </p>
          </div>
        </div>
      </div>

      {/* Booking Modal */}
      {showBookingModal && (
        <BookingModal
          onClose={() => setShowBookingModal(false)}
          onBook={async (data) => {
            try {
              const result = await aiService.bookPsychologist(data);

              setShowBookingModal(false);

              toast.success('Your booking request has been submitted.');

              setMessages((previous) => [
                ...previous,
                {
                  id: `booking-${Date.now()}`,
                  role: 'assistant',
                  content:
                    'Your session request has been submitted and is pending confirmation. Please check your bookings for updates. Thank you for taking this step toward your wellbeing.',
                  timestamp: new Date().toISOString(),
                  booking_status: result?.status || 'pending',
                },
              ]);
            } catch (error) {
              console.error('Booking request failed:', error);

              const errorMessage =
                error.response?.data?.error ||
                error.response?.data?.detail ||
                'Failed to submit your booking request. Please try again.';

              toast.error(errorMessage);
            }
          }}
          context={bookingContext}
        />
      )}
    </div>
  );
};

export default AIChat;