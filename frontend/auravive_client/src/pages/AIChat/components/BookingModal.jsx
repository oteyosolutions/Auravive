import React, { useState, useEffect } from 'react';
import {
  XMarkIcon,
  CalendarIcon,
  ClockIcon,
  UserIcon,
  StarIcon,
  PhoneIcon,
  VideoCameraIcon,
  ShieldCheckIcon,
} from '@heroicons/react/24/outline';
import aiService from '../../../services/aiService';
import toast from 'react-hot-toast';

const CheckCircleIcon = ({ className }) => (
  <svg
    className={className}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
    />
  </svg>
);

const getLocalDateString = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

const BookingModal = ({ onClose, onBook, context }) => {
  const [psychologists, setPsychologists] = useState([]);
  const [selected, setSelected] = useState(null);
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [sessionType, setSessionType] = useState('video');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState('select');
  const [loadError, setLoadError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;

    const fetchPsychologists = async () => {
      try {
        setLoading(true);
        setLoadError('');

        const data = await aiService.getPsychologists();

        const list = Array.isArray(data)
          ? data
          : Array.isArray(data?.results)
            ? data.results
            : [];

        if (!active) return;

        setPsychologists(list);

        if (list.length > 0) {
          setSelected((previous) => {
            if (previous && list.some((item) => item.id === previous.id)) {
              return list.find((item) => item.id === previous.id);
            }

            return list[0];
          });
        } else {
          setSelected(null);
        }
      } catch (error) {
        console.error('Failed to load psychologists:', error);

        if (active) {
          setLoadError(
            error.response?.data?.detail ||
            'We could not load psychologists. Please try again.'
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchPsychologists();

    return () => {
      active = false;
    };
  }, [retry]);

  const getToday = () => getLocalDateString(new Date());

  const getAvailableDates = () => {
    const dates = [];
    const today = new Date();

    for (let i = 1; i <= 3; i++) {
      const nextDate = new Date(today);
      nextDate.setDate(today.getDate() + i);
      dates.push(nextDate);
    }

    return dates;
  };

  const isBookingTimeValid = () => {
    if (!date || !time) return false;

    const selectedDateTime = new Date(`${date}T${time}:00`);

    return (
      !Number.isNaN(selectedDateTime.getTime()) &&
      selectedDateTime.getTime() > Date.now()
    );
  };

  const handleNext = () => {
    if (!selected?.id) {
      toast.error('Please select a psychologist.');
      return;
    }

    if (!date) {
      toast.error('Please select a date.');
      return;
    }

    if (!time) {
      toast.error('Please select a time.');
      return;
    }

    if (!isBookingTimeValid()) {
      toast.error('Please choose a future date and time.');
      return;
    }

    setStep('confirm');
  };

  const handleBack = () => {
    if (!submitting) {
      setStep('select');
    }
  };

  const handleSubmit = async () => {
    if (!selected?.id || !isBookingTimeValid()) {
      toast.error('Please check your booking details.');
      setStep('select');
      return;
    }

    const localDateTime = new Date(`${date}T${time}:00`);

    if (Number.isNaN(localDateTime.getTime())) {
      toast.error('The selected date or time is invalid.');
      return;
    }

    const bookingData = {
      psychologist_id: selected.id,
      scheduled_date: localDateTime.toISOString(),
      duration_minutes: 60,
      session_type: sessionType,
      booking_type: 'psychologist',
      notes: context || '',
    };

    try {
      setSubmitting(true);
      await onBook(bookingData);
    } catch (error) {
      console.error('Booking submission failed:', error);
      toast.error('Could not submit your booking. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderSelectStep = () => (
    <div className="space-y-6">
      {context && (
        <div className="bg-indigo-50 rounded-lg p-3 border border-indigo-200">
          <p className="text-sm text-indigo-800">
            <span className="font-medium">Based on your conversation:</span>{' '}
            {context}
          </p>
        </div>
      )}

      {/* Session Type */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Session Type
        </label>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setSessionType('video')}
            aria-pressed={sessionType === 'video'}
            className={`p-3 rounded-lg border-2 text-center transition-all ${
              sessionType === 'video'
                ? 'border-indigo-600 bg-indigo-50'
                : 'border-gray-200 hover:border-indigo-300'
            }`}
          >
            <VideoCameraIcon className="w-6 h-6 mx-auto mb-1 text-indigo-600" />
            <p className="text-sm font-medium">Video Call</p>
            <p className="text-xs text-gray-500">Video session</p>
          </button>

          <button
            type="button"
            onClick={() => setSessionType('audio')}
            aria-pressed={sessionType === 'audio'}
            className={`p-3 rounded-lg border-2 text-center transition-all ${
              sessionType === 'audio'
                ? 'border-indigo-600 bg-indigo-50'
                : 'border-gray-200 hover:border-indigo-300'
            }`}
          >
            <PhoneIcon className="w-6 h-6 mx-auto mb-1 text-indigo-600" />
            <p className="text-sm font-medium">Phone Call</p>
            <p className="text-xs text-gray-500">Audio only</p>
          </button>
        </div>
      </div>

      {/* Psychologist Selection */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Select Psychologist
        </label>

        {psychologists.length === 0 ? (
          <div className="rounded-lg border border-gray-200 p-4 text-sm text-gray-600">
            No psychologists are currently available for booking.
          </div>
        ) : (
          <div className="space-y-3 max-h-60 overflow-y-auto">
            {psychologists.map((psych) => (
              <button
                key={psych.id}
                type="button"
                onClick={() => setSelected(psych)}
                aria-pressed={selected?.id === psych.id}
                className={`w-full p-4 rounded-lg border-2 text-left transition-all ${
                  selected?.id === psych.id
                    ? 'border-indigo-600 bg-indigo-50 shadow-sm'
                    : 'border-gray-200 hover:border-indigo-300 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-r from-indigo-100 to-purple-100 flex items-center justify-center flex-shrink-0">
                    <UserIcon className="w-6 h-6 text-indigo-600" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900">
                      {psych.name || 'Psychologist'}
                    </p>

                    <p className="text-sm text-gray-500">
                      {psych.specialty || 'Specialty not provided'}
                    </p>

                    <div className="flex items-center flex-wrap gap-2 mt-1">
                      <StarIcon className="w-4 h-4 text-yellow-400" />

                      <span className="text-sm font-medium text-gray-700">
                        {psych.rating ?? 'New'}
                      </span>

                      <span className="text-sm text-gray-400">
                        ({psych.reviews_count ?? psych.review_count ?? 0} reviews)
                      </span>

                      {psych.experience_years != null && (
                        <span className="text-xs text-gray-400">
                          {psych.experience_years} years experience
                        </span>
                      )}
                    </div>
                  </div>

                  {selected?.id === psych.id && (
                    <CheckCircleIcon className="w-6 h-6 text-indigo-600 flex-shrink-0" />
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Date and Time */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <CalendarIcon className="w-4 h-4 inline mr-1" />
            Date
          </label>

          <input
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            min={getToday()}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <ClockIcon className="w-4 h-4 inline mr-1" />
            Time
          </label>

          <input
            type="time"
            value={time}
            onChange={(event) => setTime(event.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            required
          />
        </div>
      </div>

      {/* Quick Date Selection */}
      <div>
        <p className="text-xs text-gray-500 mb-2">
          Quick date selection:
        </p>

        <div className="flex gap-2 flex-wrap">
          {getAvailableDates().map((availableDate) => {
            const dateValue = getLocalDateString(availableDate);

            return (
              <button
                key={dateValue}
                type="button"
                onClick={() => setDate(dateValue)}
                className={`px-3 py-1 text-xs rounded-full border transition-colors ${
                  date === dateValue
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                    : 'border-gray-200 hover:border-indigo-300'
                }`}
              >
                {availableDate.toLocaleDateString('en-US', {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                })}
              </button>
            );
          })}
        </div>
      </div>

      <p className="text-xs text-gray-500">
        Your selected date and time are a request. The session is not confirmed
        until the provider or platform confirms it.
      </p>
    </div>
  );

  const renderConfirmStep = () => {
    const consultationFee = selected?.consultation_fee;

    return (
      <div className="space-y-6">
        <div className="bg-green-50 rounded-lg p-4 border border-green-200 text-center">
          <CheckCircleIcon className="w-12 h-12 text-green-500 mx-auto mb-2" />

          <h3 className="text-lg font-semibold text-gray-900">
            Review Your Booking
          </h3>

          <p className="text-sm text-gray-600">
            Check the details before submitting your request.
          </p>
        </div>

        <div className="bg-gray-50 rounded-lg p-4 space-y-3">
          <div className="flex justify-between gap-4 text-sm">
            <span className="text-gray-500">Psychologist</span>
            <span className="font-medium text-gray-900 text-right">
              {selected?.name || 'Not selected'}
            </span>
          </div>

          <div className="flex justify-between gap-4 text-sm">
            <span className="text-gray-500">Specialty</span>
            <span className="font-medium text-gray-900 text-right">
              {selected?.specialty || 'Not provided'}
            </span>
          </div>

          <div className="flex justify-between gap-4 text-sm">
            <span className="text-gray-500">Date</span>
            <span className="font-medium text-gray-900 text-right">
              {new Date(`${date}T00:00:00`).toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              })}
            </span>
          </div>

          <div className="flex justify-between gap-4 text-sm">
            <span className="text-gray-500">Time</span>
            <span className="font-medium text-gray-900 text-right">
              {new Date(`2000-01-01T${time}:00`).toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          </div>

          <div className="flex justify-between gap-4 text-sm">
            <span className="text-gray-500">Session Type</span>
            <span className="font-medium text-gray-900 capitalize">
              {sessionType} Call
            </span>
          </div>

          <div className="flex justify-between gap-4 text-sm">
            <span className="text-gray-500">Duration</span>
            <span className="font-medium text-gray-900">
              60 minutes
            </span>
          </div>

          {consultationFee != null && (
            <div className="flex justify-between gap-4 text-sm pt-2 border-t border-gray-200">
              <span className="text-gray-500">Consultation fee</span>
              <span className="font-bold text-indigo-600">
                {consultationFee}
              </span>
            </div>
          )}
        </div>

        <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
          <p className="text-sm text-blue-800 flex items-start">
            <ShieldCheckIcon className="w-5 h-5 mr-2 flex-shrink-0 mt-0.5" />

            <span>
              Please avoid including highly sensitive personal information in
              booking notes. Your booking will be subject to confirmation.
            </span>
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">

        {/* Modal Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 sticky top-0 bg-white z-10">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              {step === 'select'
                ? 'Book a Psychologist Session'
                : 'Confirm Booking'}
            </h2>

            <p className="text-sm text-gray-500">
              {step === 'select'
                ? 'Choose a psychologist and a suitable session time'
                : 'Review your session details'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close booking window"
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50"
          >
            <XMarkIcon className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : loadError ? (
            <div className="py-8 text-center">
              <p className="text-sm text-red-600 mb-4">
                {loadError}
              </p>

              <button
                type="button"
                onClick={() => setRetry((previous) => previous + 1)}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
              >
                Try Again
              </button>
            </div>
          ) : psychologists.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-gray-700 font-medium">
                No psychologists available
              </p>

              <p className="text-sm text-gray-500 mt-2">
                Please try again later or contact support.
              </p>
            </div>
          ) : (
            <>
              {/* Progress Indicator */}
              <div className="flex items-center justify-center mb-6">
                <div className="flex items-center space-x-2">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                      step === 'select'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-indigo-100 text-indigo-600'
                    }`}
                  >
                    1
                  </div>

                  <div
                    className={`w-12 h-0.5 ${
                      step === 'confirm'
                        ? 'bg-indigo-600'
                        : 'bg-gray-300'
                    }`}
                  />

                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                      step === 'confirm'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-gray-200 text-gray-500'
                    }`}
                  >
                    2
                  </div>
                </div>
              </div>

              {step === 'select'
                ? renderSelectStep()
                : renderConfirmStep()}

              {/* Footer Actions */}
              <div className="flex justify-end flex-wrap gap-3 pt-4 border-t border-gray-200 mt-6">
                {step === 'confirm' && (
                  <button
                    type="button"
                    onClick={handleBack}
                    disabled={submitting}
                    className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50"
                  >
                    Back
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={step === 'select' ? handleNext : handleSubmit}
                  disabled={
                    submitting ||
                    (step === 'select' && !selected?.id)
                  }
                  className={`px-6 py-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                    step === 'select'
                      ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                      : 'bg-green-600 text-white hover:bg-green-700'
                  }`}
                >
                  {submitting
                    ? 'Submitting...'
                    : step === 'select'
                      ? 'Continue'
                      : 'Submit Booking Request'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default BookingModal;