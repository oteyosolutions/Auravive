
import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../hooks/useAuth';
import coursesService from '../../services/coursesService';
import toast from 'react-hot-toast';
import {
  AcademicCapIcon,
  ClockIcon,
  CheckCircleIcon,
  ArrowPathIcon,
  StarIcon,
  MagnifyingGlassIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';

import CourseCard from './components/CourseCard';
import CourseDetail from './components/CourseDetail';
import CoursePlayer from './components/CoursePlayer';

const Courses = () => {
  const { isPremium } = useAuth();

  const [courses, setCourses] = useState([]);
  const [enrolledCourses, setEnrolledCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [selectedLesson, setSelectedLesson] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('all');
  const [view, setView] = useState('grid');

  // Load courses and the user's enrolled courses.
  const fetchData = useCallback(async () => {
    setLoading(true);

    try {
      const [coursesRes, enrolledRes] = await Promise.all([
        coursesService.getCourses({
          search: searchTerm || undefined,
          is_premium:
            filter === 'premium'
              ? true
              : filter === 'free'
                ? false
                : undefined,
        }),
        coursesService.getEnrolledCourses(),
      ]);

      setCourses(
        Array.isArray(coursesRes)
          ? coursesRes
          : coursesRes.results || []
      );

      setEnrolledCourses(
        Array.isArray(enrolledRes)
          ? enrolledRes
          : enrolledRes.results || []
      );
    } catch (error) {
      console.error('Course loading error:', error);
      toast.error('Failed to load courses. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [filter, searchTerm]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Enroll in a course.
  const handleEnroll = async (courseId) => {
    try {
      await coursesService.enrollCourse(courseId);

      toast.success('Enrolled successfully!');
      await fetchData();

    } catch (error) {
      console.error('Course enrollment error:', error);

      toast.error(
        error.response?.data?.detail ||
        'Failed to enroll in this course.'
      );
    }
  };

  // Unenroll from a course.
  const handleUnenroll = async (courseId) => {
    const confirmed = window.confirm(
      'Are you sure you want to unenroll from this course?'
    );

    if (!confirmed) return;

    try {
      await coursesService.unenrollCourse(courseId);

      toast.success('Unenrolled successfully.');
      await fetchData();

    } catch (error) {
      console.error('Course unenrollment error:', error);

      toast.error(
        error.response?.data?.detail ||
        'Failed to unenroll from this course.'
      );
    }
  };

  // Open a selected lesson.
  const handleStartLesson = (course, lesson) => {
    setSelectedCourse(course);
    setSelectedLesson(lesson);
  };

  // Save lesson completion to the backend.
  const handleCompleteLesson = async () => {
    if (!selectedCourse || !selectedLesson) {
      toast.error('Unable to identify this lesson.');
      throw new Error('Missing selected course or lesson.');
    }

    try {
      await coursesService.updateLessonProgress(
        selectedCourse.id,
        selectedLesson.id,
        {
          is_completed: true,
        }
      );

      toast.success('Lesson completed successfully!');

      await fetchData();

    } catch (error) {
      console.error('Lesson completion error:', error);

      toast.error(
        error.response?.data?.detail ||
        'Could not save lesson progress. Please try again.'
      );

      // Keep the player open if saving failed.
      throw error;
    }
  };

  // Check whether the user is enrolled.
  const isEnrolled = (courseId) => {
    return enrolledCourses.some(
      (course) => course.id === courseId
    );
  };

  // Get the user's progress for a course.
  const getCourseProgress = (courseId) => {
    const enrolled = enrolledCourses.find(
      (course) => course.id === courseId
    );

    return enrolled?.progress_percentage || 0;
  };

  // Apply the selected course filter.
  const displayedCourses =
    filter === 'enrolled'
      ? courses.filter((course) => isEnrolled(course.id))
      : courses;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <ArrowPathIcon className="w-12 h-12 text-indigo-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Online Courses
          </h1>

          <p className="text-gray-500">
            Learn and grow with expert-led courses.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <span className="text-sm text-gray-500">
            {isPremium ? 'Premium Member' : 'Free Plan'}
          </span>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-4">

        <div className="flex-1 relative">
          <input
            type="text"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search courses..."
            className="w-full px-4 py-3 pl-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          />

          <MagnifyingGlassIcon className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />

          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="absolute right-4 top-3.5 text-gray-400 hover:text-gray-600"
              aria-label="Clear search"
            >
              <XMarkIcon className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { value: 'all', label: 'All' },
            { value: 'enrolled', label: 'My Courses' },
            { value: 'free', label: 'Free' },
            { value: 'premium', label: 'Premium' },
          ].map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setFilter(option.value)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === option.value
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">

        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center">
              <AcademicCapIcon className="w-5 h-5 text-indigo-600" />
            </div>

            <div>
              <p className="text-sm text-gray-500">Total Courses</p>
              <p className="text-xl font-bold text-gray-900">
                {courses.length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
              <CheckCircleIcon className="w-5 h-5 text-green-600" />
            </div>

            <div>
              <p className="text-sm text-gray-500">Enrolled</p>
              <p className="text-xl font-bold text-gray-900">
                {enrolledCourses.length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center">
              <StarIcon className="w-5 h-5 text-yellow-600" />
            </div>

            <div>
              <p className="text-sm text-gray-500">Premium</p>
              <p className="text-xl font-bold text-gray-900">
                {courses.filter((course) => course.is_premium).length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
              <ClockIcon className="w-5 h-5 text-purple-600" />
            </div>

            <div>
              <p className="text-sm text-gray-500">In Progress</p>
              <p className="text-xl font-bold text-gray-900">
                {
                  enrolledCourses.filter(
                    (course) =>
                      course.progress_percentage > 0 &&
                      course.progress_percentage < 100
                  ).length
                }
              </p>
            </div>
          </div>
        </div>

      </div>

      {/* View Toggle */}
      <div className="flex items-center justify-between">

        <p className="text-sm text-gray-500">
          {displayedCourses.length} courses found
        </p>

        <div className="flex space-x-2">

          <button
            type="button"
            onClick={() => setView('grid')}
            className={`p-2 rounded-lg transition-colors ${
              view === 'grid'
                ? 'bg-indigo-100 text-indigo-600'
                : 'text-gray-400 hover:text-gray-600'
            }`}
            aria-label="Grid view"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6h2a2 2 0 012 2v2H6a2 2 0 01-2-2V6zm10 0h2a2 2 0 012 2v2h-2a2 2 0 01-2-2V6zm-10 10h2a2 2 0 012 2v2H6a2 2 0 01-2-2v-2zm10 0h2a2 2 0 012 2v2h-2a2 2 0 01-2-2v-2z"
              />
            </svg>
          </button>

          <button
            type="button"
            onClick={() => setView('list')}
            className={`p-2 rounded-lg transition-colors ${
              view === 'list'
                ? 'bg-indigo-100 text-indigo-600'
                : 'text-gray-400 hover:text-gray-600'
            }`}
            aria-label="List view"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          </button>

        </div>
      </div>

      {/* Courses */}
      <div
        className={`grid ${
          view === 'grid'
            ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
            : 'grid-cols-1'
        } gap-6`}
      >
        {displayedCourses.length === 0 ? (
          <div className="col-span-full text-center py-12 bg-white rounded-xl border border-gray-200">
            <AcademicCapIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />

            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No courses found
            </h3>

            <p className="text-gray-500">
              Try adjusting your search or filters.
            </p>
          </div>
        ) : (
          displayedCourses.map((course) => (
            <CourseCard
              key={course.id}
              course={course}
              isEnrolled={isEnrolled(course.id)}
              progress={getCourseProgress(course.id)}
              isPremium={isPremium}
              view={view}
              onEnroll={() => handleEnroll(course.id)}
              onUnenroll={() => handleUnenroll(course.id)}
              onView={() => setSelectedCourse(course)}
            />
          ))
        )}
      </div>

      {/* Course Details */}
      {selectedCourse && (
        <CourseDetail
          course={selectedCourse}
          isEnrolled={isEnrolled(selectedCourse.id)}
          progress={getCourseProgress(selectedCourse.id)}
          isPremium={isPremium}
          onClose={() => setSelectedCourse(null)}
          onEnroll={() => handleEnroll(selectedCourse.id)}
          onStartLesson={(lesson) =>
            handleStartLesson(selectedCourse, lesson)
          }
        />
      )}

      {/* Course Player */}
      {selectedLesson && selectedCourse && (
        <CoursePlayer
          course={selectedCourse}
          lesson={selectedLesson}
          onClose={() => {
            setSelectedLesson(null);
            setSelectedCourse(null);
          }}
          onComplete={handleCompleteLesson}
        />
      )}

    </div>
  );
};

export default Courses;
