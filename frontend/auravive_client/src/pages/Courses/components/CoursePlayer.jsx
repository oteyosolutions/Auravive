
import React, { useState } from 'react';
import {
  XMarkIcon,
  CheckCircleIcon,
  AcademicCapIcon,
  ClockIcon,
  PlayIcon,
  
} from '@heroicons/react/24/outline';

const CoursePlayer = ({
  course,
  lesson,
  onClose,
  onComplete,
}) => {
  const [saving, setSaving] = useState(false);

  const lessons = course.lessons || [];

  const lessonIndex = lessons.findIndex(
    (item) => item.id === lesson.id
  );

  const lessonNumber = lessonIndex >= 0
    ? lessonIndex + 1
    : null;

  const handleComplete = async () => {
    if (saving) return;

    try {
      setSaving(true);

      await onComplete();

      // Close only after the backend confirms completion.
      onClose();

    } catch (error) {
      // Keep the player open so the user can retry.
      console.error('Unable to complete lesson:', error);

    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/95 flex flex-col z-50 overflow-y-auto">

      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 bg-gray-900 border-b border-gray-700">

        <div className="min-w-0">
          <p className="text-sm text-gray-400 truncate">
            {course.title}
          </p>

          <h2 className="text-lg font-semibold text-white truncate">
            {lesson.title}
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          disabled={saving}
          className="ml-4 p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg disabled:opacity-50"
          aria-label="Close course player"
        >
          <XMarkIcon className="w-6 h-6" />
        </button>

      </div>

      {/* Lesson Content */}
      <div className="flex-1 w-full max-w-5xl mx-auto p-4 sm:p-6">

        {/* Lesson Information */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">

          <div>
            <p className="text-sm text-indigo-300 font-medium">
              Course lesson
            </p>

            <h1 className="text-2xl font-bold text-white mt-1">
              {lesson.title}
            </h1>
          </div>

          <div className="flex items-center gap-4 text-sm text-gray-400">

            {lesson.duration && (
              <span className="flex items-center gap-1">
                <ClockIcon className="w-4 h-4" />
                {lesson.duration}
              </span>
            )}

            {lessonNumber !== null && (
              <span>
                Lesson {lessonNumber} of {lessons.length}
              </span>
            )}

          </div>
        </div>

        {/* Video Player */}
        {lesson.video_url ? (
          <div className="bg-black rounded-xl overflow-hidden shadow-2xl border border-gray-800">

            <video
              key={lesson.id}
              src={lesson.video_url}
              controls
              playsInline
              preload="metadata"
              className="w-full max-h-[65vh] bg-black"
            >
              Your browser does not support HTML5 video.
            </video>

          </div>
        ) : (
          <div className="bg-gray-900 rounded-xl border border-gray-800 p-8 sm:p-12 text-center">

            <div className="w-20 h-20 mx-auto mb-5 rounded-full bg-indigo-500/10 flex items-center justify-center">
              <AcademicCapIcon className="w-10 h-10 text-indigo-400" />
            </div>

            <h3 className="text-xl font-semibold text-white mb-2">
              Written Lesson
            </h3>

            <p className="text-gray-400">
              Read through the lesson content below.
            </p>

          </div>
        )}

        {/* Lesson Text */}
        {lesson.content ? (
          <div className="mt-6 bg-white rounded-xl p-5 sm:p-8">

            <h3 className="text-lg font-bold text-gray-900 mb-4">
              Lesson Content
            </h3>

            <div className="text-gray-700 leading-7 whitespace-pre-wrap break-words">
              {lesson.content}
            </div>

          </div>
        ) : !lesson.video_url ? (
          <div className="mt-6 bg-gray-900 border border-gray-800 rounded-xl p-6 text-center">
            <p className="text-gray-400">
              No written content has been added to this lesson yet.
            </p>
          </div>
        ) : null}

        {/* Lesson Completion */}
        <div className="mt-8 bg-gray-900 border border-gray-800 rounded-xl p-5 sm:p-6">

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">

            <div>
              <h3 className="text-lg font-semibold text-white">
                Finished this lesson?
              </h3>

              <p className="text-sm text-gray-400 mt-1">
                Mark this lesson as complete to update your learning progress.
              </p>
            </div>

            <button
              type="button"
              onClick={handleComplete}
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {saving ? (
                <>
                  <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <CheckCircleIcon className="w-5 h-5" />
                  Mark Lesson Complete
                </>
              )}
            </button>

          </div>

        </div>

        {/* Course Navigation Information */}
        <div className="mt-6 flex items-center justify-between text-sm text-gray-400">

          <span className="flex items-center gap-2">
            <PlayIcon className="w-4 h-4" />
            {course.title}
          </span>

          <span>
            {lessons.length} total lessons
          </span>

        </div>

      </div>
    </div>
  );
};

export default CoursePlayer;
