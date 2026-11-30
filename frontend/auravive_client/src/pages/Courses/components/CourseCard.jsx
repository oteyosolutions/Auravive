
import React from 'react';
import {
  AcademicCapIcon,
  ClockIcon,
  UserGroupIcon,
  CheckCircleIcon,
  PlayIcon,
  LockClosedIcon,
} from '@heroicons/react/24/outline';

const CourseCard = ({
  course,
  isEnrolled,
  progress = 0,
  isPremium,
  view = 'grid',
  onEnroll,
  onUnenroll,
  onView,
}) => {
  const premiumLocked = course.is_premium && !isPremium && !isEnrolled;

  return (
    <div
      className={`bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow ${
        view === 'list' ? 'md:flex' : ''
      }`}
    >
      <div
        className={`relative bg-gradient-to-r from-indigo-600 to-purple-600 flex items-center justify-center ${
          view === 'list' ? 'h-48 md:w-64 md:shrink-0' : 'h-48'
        }`}
      >
        {course.thumbnail ? (
          <img
            src={course.thumbnail}
            alt={course.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <AcademicCapIcon className="w-20 h-20 text-white/60" />
        )}

        {course.is_premium && (
          <span className="absolute top-3 right-3 bg-yellow-400 text-yellow-900 px-3 py-1 rounded-full text-xs font-semibold">
            Premium
          </span>
        )}

        {isEnrolled && (
          <span className="absolute top-3 left-3 bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1">
            <CheckCircleIcon className="w-4 h-4" />
            Enrolled
          </span>
        )}
      </div>

      <div className="p-5 flex-1">
        <h3 className="text-lg font-bold text-gray-900 line-clamp-2">
          {course.title}
        </h3>

        <p className="text-sm text-gray-500 mt-1">
          By {course.instructor || 'Auravive'}
        </p>

        <p className="text-sm text-gray-600 mt-3 line-clamp-3">
          {course.description}
        </p>

        <div className="flex flex-wrap items-center gap-4 mt-4 text-sm text-gray-500">
          <span className="flex items-center gap-1">
            <ClockIcon className="w-4 h-4" />
            {course.duration || 'Flexible'}
          </span>

          <span className="flex items-center gap-1">
            <AcademicCapIcon className="w-4 h-4" />
            {course.lessons_count ?? course.lessons?.length ?? 0} lessons
          </span>

          <span className="flex items-center gap-1">
            <UserGroupIcon className="w-4 h-4" />
            {course.enrolled_count || 0} enrolled
          </span>
        </div>

        {isEnrolled && (
          <div className="mt-4">
            <div className="flex justify-between text-xs text-gray-500 mb-1">
              <span>Learning progress</span>
              <span>{progress}%</span>
            </div>

            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-indigo-600 h-2 rounded-full transition-all"
                style={{
                  width: `${Math.min(100, Math.max(0, progress))}%`,
                }}
              />
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-2 mt-5">
          <button
            onClick={onView}
            className="flex-1 min-w-[110px] px-4 py-2 border border-indigo-600 text-indigo-600 rounded-lg hover:bg-indigo-50 transition-colors flex items-center justify-center gap-2"
          >
            <PlayIcon className="w-4 h-4" />
            View Course
          </button>

          {isEnrolled ? (
            <button
              onClick={onUnenroll}
              className="px-4 py-2 text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
            >
              Unenroll
            </button>
          ) : premiumLocked ? (
            <button
              type="button"
              disabled
              className="px-4 py-2 bg-gray-100 text-gray-500 rounded-lg cursor-not-allowed flex items-center gap-2"
              title="A premium subscription is required"
            >
              <LockClosedIcon className="w-4 h-4" />
              Premium Required
            </button>
          ) : (
            <button
              onClick={onEnroll}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
            >
              Enroll Now
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default CourseCard;
