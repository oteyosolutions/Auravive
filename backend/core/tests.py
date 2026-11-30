
from django.contrib.auth import get_user_model
from django.urls import reverse

from rest_framework import status
from rest_framework.test import APITestCase, APIClient

from .models import Course, CourseLesson, EnrollmentProgress


User = get_user_model()


class CourseAPITests(APITestCase):

    def setUp(self):
        self.client = APIClient()

        self.free_user = User.objects.create_user(
            username='freeuser',
            email='free@example.com',
            password='TestPassword123!'
        )

        self.premium_user = User.objects.create_user(
            username='premiumuser',
            email='premium@example.com',
            password='TestPassword123!',
            plan_type='premium'
        )

        self.other_user = User.objects.create_user(
            username='otheruser',
            email='other@example.com',
            password='TestPassword123!'
        )

        self.free_course = Course.objects.create(
            title='Free Course',
            description='A free course for testing.',
            instructor='Test Instructor',
            duration='2 weeks',
            is_premium=False
        )

        self.premium_course = Course.objects.create(
            title='Premium Course',
            description='A premium course for testing.',
            instructor='Test Instructor',
            duration='4 weeks',
            is_premium=True
        )

        self.free_lesson = CourseLesson.objects.create(
            course=self.free_course,
            title='Free Lesson',
            content='Free lesson content.',
            duration='10 minutes',
            order=1,
            is_free=True
        )

        self.paid_lesson = CourseLesson.objects.create(
            course=self.free_course,
            title='Paid Lesson',
            content='Paid lesson content.',
            duration='20 minutes',
            order=2,
            is_free=False
        )

        self.premium_lesson = CourseLesson.objects.create(
            course=self.premium_course,
            title='Premium Lesson',
            content='Premium lesson content.',
            duration='30 minutes',
            order=1,
            is_free=False
        )

    def authenticate(self, user):
        self.client.force_authenticate(user=user)

    def enroll_url(self, course):
        return reverse('course-enroll', kwargs={'pk': course.pk})

    def progress_url(self, course):
        return reverse('course-progress', kwargs={'pk': course.pk})

    def lesson_progress_url(self, course, lesson):
        return reverse(
            'course-lesson-progress',
            kwargs={
                'pk': course.pk,
                'lesson_id': lesson.pk
            }
        )

    def test_course_list_is_public(self):
        response = self.client.get(reverse('course-list'))

        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_enrollment_requires_authentication(self):
        response = self.client.post(
            self.enroll_url(self.free_course)
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED
        )

    def test_free_user_can_enroll_in_free_course(self):
        self.authenticate(self.free_user)

        response = self.client.post(
            self.enroll_url(self.free_course)
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(
            self.free_course.enrolled.filter(
                id=self.free_user.id
            ).exists()
        )

    def test_free_user_cannot_enroll_in_premium_course(self):
        self.authenticate(self.free_user)

        response = self.client.post(
            self.enroll_url(self.premium_course)
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN
        )

        self.assertFalse(
            self.premium_course.enrolled.filter(
                id=self.free_user.id
            ).exists()
        )

    def test_premium_user_can_enroll_in_premium_course(self):
        self.authenticate(self.premium_user)

        response = self.client.post(
            self.enroll_url(self.premium_course)
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(
            self.premium_course.enrolled.filter(
                id=self.premium_user.id
            ).exists()
        )

    def test_non_enrolled_user_can_complete_free_lesson(self):
        self.authenticate(self.free_user)

        response = self.client.post(
            self.lesson_progress_url(
                self.free_course,
                self.free_lesson
            ),
            {'is_completed': True},
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED
        )

        self.assertTrue(
            EnrollmentProgress.objects.filter(
                user=self.free_user,
                course=self.free_course,
                lesson=self.free_lesson,
                is_completed=True
            ).exists()
        )

    def test_non_enrolled_user_cannot_complete_paid_lesson(self):
        self.authenticate(self.free_user)

        response = self.client.post(
            self.lesson_progress_url(
                self.free_course,
                self.paid_lesson
            ),
            {'is_completed': True},
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN
        )

    def test_free_user_cannot_complete_paid_premium_lesson(self):
        self.authenticate(self.free_user)

        self.premium_course.enrolled.add(self.free_user)

        response = self.client.post(
            self.lesson_progress_url(
                self.premium_course,
                self.premium_lesson
            ),
            {'is_completed': True},
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN
        )

    def test_premium_user_can_complete_premium_lesson(self):
        self.authenticate(self.premium_user)

        self.premium_course.enrolled.add(self.premium_user)

        response = self.client.post(
            self.lesson_progress_url(
                self.premium_course,
                self.premium_lesson
            ),
            {'is_completed': True},
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED
        )

    def test_repeated_completion_updates_existing_record(self):
        self.authenticate(self.free_user)
        self.free_course.enrolled.add(self.free_user)

        url = self.lesson_progress_url(
            self.free_course,
            self.paid_lesson
        )

        first_response = self.client.post(
            url,
            {'is_completed': True},
            format='json'
        )

        second_response = self.client.post(
            url,
            {'is_completed': False},
            format='json'
        )

        self.assertEqual(
            first_response.status_code,
            status.HTTP_201_CREATED
        )

        self.assertEqual(
            second_response.status_code,
            status.HTTP_200_OK
        )

        self.assertEqual(
            EnrollmentProgress.objects.filter(
                user=self.free_user,
                course=self.free_course,
                lesson=self.paid_lesson
            ).count(),
            1
        )

        progress = EnrollmentProgress.objects.get(
            user=self.free_user,
            course=self.free_course,
            lesson=self.paid_lesson
        )

        self.assertFalse(progress.is_completed)
        self.assertIsNone(progress.completed_at)

    def test_user_cannot_view_another_users_course_progress(self):
        self.authenticate(self.other_user)

        self.free_course.enrolled.add(self.free_user)

        response = self.client.get(
            self.progress_url(self.free_course)
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN
        )

    def test_invalid_completion_value_is_rejected(self):
        self.authenticate(self.free_user)

        response = self.client.post(
            self.lesson_progress_url(
                self.free_course,
                self.free_lesson
            ),
            {'is_completed': 'not-a-boolean'},
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST
        )

    def test_lesson_from_another_course_returns_404(self):
        self.authenticate(self.free_user)

        response = self.client.post(
            self.lesson_progress_url(
                self.premium_course,
                self.free_lesson
            ),
            {'is_completed': True},
            format='json'
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_404_NOT_FOUND
        )
