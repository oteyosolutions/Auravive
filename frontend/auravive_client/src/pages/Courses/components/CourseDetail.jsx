
import React from 'react';
import {
  XMarkIcon,
  ClockIcon,
  UserGroupIcon,
  CheckCircleIcon,
  PlayIcon,
  BookOpenIcon,
  AcademicCapIcon,
  LockClosedIcon,
} from '@heroicons/react/24/outline';

const CourseDetail = ({
  course,
  isEnrolled,
  progress,
  isPremium,
  onClose,
  onEnroll,
  onStartLesson,
}) => {
  const canEnroll = !course.is_premium || isPremium;
  const canAccessPaidLessons = isEnrolled;

  const availableLessons = course.lessons?.filter(
    lesson => lesson.is_free || canAccessPaidLessons
  ) || [];

  const handleLessonClick = (lesson) => {
    if (lesson.is_free || canAccessPaidLessons) {
      onStartLesson(lesson);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">

        {/* Header */}
        <div className="relative">
          <div className="w-full h-64 bg-gradient-to-r from-indigo-600 to-purple-600 flex items-center justify-center">
            {course.thumbnail ? (
              <img
                src={course.thumbnail}
                alt={course.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <AcademicCapIcon className="w-24 h-24 text-white/50" />
            )}

            <button
              onClick={onClose}
              aria-label="Close course details"
              className="absolute top-4 right-4 p-2 bg-black/50 text-white rounded-lg hover:bg-black/70 transition-colors"
            >
              <XMarkIcon className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Course Information */}
        <div className="p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">
                {course.title}
              </h2>
              <p className="text-gray-600">
                By {course.instructor || 'Auravive'}
              </p>
            </div>

            {course.is_premium && (
              <span className="bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full text-sm">
                Premium Course
              </span>
            )}
          </div>

          {/* Statistics */}
          <div className="flex flex-wrap items-center gap-4 mt-4">
            <span className="flex items-center text-sm text-gray-500">
              <ClockIcon className="w-4 h-4 mr-1" />
              {course.duration || 'Flexible'}
            </span>

            <span className="flex items-center text-sm text-gray-500">
              <BookOpenIcon className="w-4 h-4 mr-1" />
              {course.lessons_count ?? course.lessons?.length ?? 0} lessons
            </span>

            <span className="flex items-center text-sm text-gray-500">
              <UserGroupIcon className="w-4 h-4 mr-1" />
              {course.enrolled_count || 0} enrolled
            </span>

            {isEnrolled && (
              <span className="flex items-center text-sm text-green-600">
                <CheckCircleIcon className="w-4 h-4 mr-1" />
                {progress}% complete
              </span>
            )}
          </div>

          {/* Description */}
          <div className="mt-6">
            <h3 className="font-semibold text-gray-900 mb-2">
              About this course
            </h3>
            <p className="text-gray-600 leading-relaxed whitespace-pre-line">
              {course.description}
            </p>
          </div>

          {/* Lessons */}
          <div className="mt-6">
            <h3 className="font-semibold text-gray-900 mb-4">
              Course Content
            </h3>

            {!course.lessons?.length ? (
              <p className="text-gray-500 bg-gray-50 rounded-lg p-4">
                No lessons have been added to this course yet.
              </p>
            ) : (
              <div className="space-y-2">
                {course.lessons.map((lesson, index) => {
                  const accessible =
                    lesson.is_free || canAccessPaidLessons;

                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      disabled={!accessible}
                      onClick={() => handleLessonClick(lesson)}
                      className={`w-full flex items-center justify-between text-left p-3 rounded-lg transition-colors ${
                        accessible
                          ? 'hover:bg-indigo-50 cursor-pointer'
                          : 'bg-gray-50 opacity-75 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <span className="text-sm font-medium text-gray-500">
                          {index + 1}
                        </span>

                        <div>
                          <p className="font-medium text-gray-900">
                            {lesson.title}
                          </p>
                          <p className="text-sm text-gray-500">
                            {lesson.duration || 'Lesson'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {lesson.is_free && !isEnrolled && (
                          <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">
                            Free Preview
                          </span>
                        )}

                        {accessible ? (
                          <PlayIcon className="w-5 h-5 text-indigo-600" />
                        ) : (
                          <LockClosedIcon className="w-5 h-5 text-gray-400" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Enrollment */}
          <div className="mt-8 flex flex-wrap justify-end gap-3 pt-4 border-t border-gray-200">
            {isEnrolled ? (
              <button
                onClick={() => {
                  const firstLesson = availableLessons[0];
                  if (firstLesson) onStartLesson(firstLesson);
                }}
                disabled={availableLessons.length === 0}
                className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
              >
                <PlayIcon className="w-5 h-5" />
                Continue Learning
              </button>
            ) : canEnroll ? (
              <button
                onClick={onEnroll}
                className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
              >
                Enroll Now
              </button>
            ) : (
              <button
                type="button"
                disabled
                title="A premium subscription is required"
                className="px-6 py-2 bg-gray-200 text-gray-500 rounded-lg cursor-not-allowed flex items-center gap-2"
              >
                <LockClosedIcon className="w-5 h-5" />
                Premium Subscription Required
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CourseDetail;
