from datetime import timedelta

from django.contrib.auth import get_user_model
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from .models import (
    Booking,
    CommunityPost,
    Course,
    CourseLesson,
    MindfulnessActivity,
    Psychologist,
    SupportCircle,
)
from .safety import is_crisis_message

User = get_user_model()


def make_user(name, **extra):
    return User.objects.create_user(
        username=name,
        email=f'{name}@example.com',
        password='TestPassword123!',
        **extra
    )


# ============ PREMIUM CONTENT IS NOT LEAKED ============
class PaywallTests(APITestCase):

    def setUp(self):
        self.free_user = make_user('freeuser')
        self.premium_user = make_user('premiumuser', plan_type='premium')

        self.activity = MindfulnessActivity.objects.create(
            name='Premium calm',
            activity_type='meditation',
            description='A premium meditation.',
            duration=10,
            audio_url='https://example.com/audio.mp3',
            video_url='https://example.com/video.mp4',
            guide_text='secret guide text',
            is_premium=True,
        )

        self.free_course = Course.objects.create(
            title='Free Course',
            description='Free.',
            instructor='Teacher',
            duration='2 weeks',
            is_premium=False,
        )
        self.premium_course = Course.objects.create(
            title='Premium Course',
            description='Premium.',
            instructor='Teacher',
            duration='4 weeks',
            is_premium=True,
        )

        CourseLesson.objects.create(
            course=self.free_course, title='Free lesson',
            content='free text', duration='5 min', order=1, is_free=True,
        )
        CourseLesson.objects.create(
            course=self.free_course, title='Paid lesson',
            content='paid text', duration='5 min', order=2, is_free=False,
        )
        CourseLesson.objects.create(
            course=self.premium_course, title='Premium lesson',
            content='premium text', duration='5 min', order=1, is_free=False,
        )

    def lessons(self, course):
        response = self.client.get(
            reverse('course-detail', kwargs={'pk': course.pk})
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        return {item['title']: item for item in response.data['lessons']}

    def test_anonymous_cannot_read_premium_activity_content(self):
        response = self.client.get(
            reverse('mindfulness-detail', kwargs={'pk': self.activity.pk})
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['locked'])
        self.assertEqual(response.data['guide_text'], '')
        self.assertEqual(response.data['audio_url'], '')
        self.assertEqual(response.data['video_url'], '')

    def test_premium_user_can_read_premium_activity_content(self):
        self.client.force_authenticate(user=self.premium_user)

        response = self.client.get(
            reverse('mindfulness-detail', kwargs={'pk': self.activity.pk})
        )

        self.assertFalse(response.data['locked'])
        self.assertEqual(response.data['guide_text'], 'secret guide text')

    def test_anonymous_sees_only_free_lesson_content(self):
        lessons = self.lessons(self.free_course)

        self.assertFalse(lessons['Free lesson']['locked'])
        self.assertEqual(lessons['Free lesson']['content'], 'free text')
        self.assertTrue(lessons['Paid lesson']['locked'])
        self.assertEqual(lessons['Paid lesson']['content'], '')

    def test_enrolled_user_sees_lessons_of_a_free_course(self):
        self.free_course.enrolled.add(self.free_user)
        self.client.force_authenticate(user=self.free_user)

        lessons = self.lessons(self.free_course)

        self.assertEqual(lessons['Paid lesson']['content'], 'paid text')

    def test_free_user_cannot_read_premium_course_even_if_enrolled(self):
        self.premium_course.enrolled.add(self.free_user)
        self.client.force_authenticate(user=self.free_user)

        lessons = self.lessons(self.premium_course)

        self.assertTrue(lessons['Premium lesson']['locked'])
        self.assertEqual(lessons['Premium lesson']['content'], '')

    def test_enrolled_premium_user_can_read_premium_course(self):
        self.premium_course.enrolled.add(self.premium_user)
        self.client.force_authenticate(user=self.premium_user)

        lessons = self.lessons(self.premium_course)

        self.assertEqual(lessons['Premium lesson']['content'], 'premium text')


# ============ COMMUNITY ============
class CommunityTests(APITestCase):

    def setUp(self):
        self.author = make_user('author')
        self.other = make_user('other')
        self.post = CommunityPost.objects.create(
            user=self.author, content='My post'
        )
        self.detail_url = reverse('post-detail', kwargs={'pk': self.post.pk})

    def test_other_user_cannot_edit_or_delete_a_post(self):
        self.client.force_authenticate(user=self.other)

        edit = self.client.patch(
            self.detail_url, {'content': 'hacked'}, format='json'
        )
        delete = self.client.delete(self.detail_url)

        self.assertEqual(edit.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(delete.status_code, status.HTTP_403_FORBIDDEN)

        self.post.refresh_from_db()
        self.assertEqual(self.post.content, 'My post')

    def test_owner_can_edit_but_cannot_reassign_the_post(self):
        self.client.force_authenticate(user=self.author)

        response = self.client.patch(
            self.detail_url,
            {'content': 'updated', 'user': self.other.id},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.post.refresh_from_db()
        self.assertEqual(self.post.content, 'updated')
        self.assertEqual(self.post.user_id, self.author.id)

    def test_other_user_can_like_and_comment(self):
        self.client.force_authenticate(user=self.other)

        like = self.client.post(
            reverse('post-like', kwargs={'pk': self.post.pk})
        )
        comment = self.client.post(
            reverse('post-comment', kwargs={'pk': self.post.pk}),
            {'content': 'Stay strong'},
            format='json',
        )

        self.assertEqual(like.status_code, status.HTTP_200_OK)
        self.assertTrue(like.data['liked'])
        self.assertEqual(comment.status_code, status.HTTP_201_CREATED)

    def test_author_cannot_report_their_own_post(self):
        self.client.force_authenticate(user=self.author)

        response = self.client.post(
            reverse('post-report', kwargs={'pk': self.post.pk})
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_reported_post_is_hidden_from_members_but_not_staff(self):
        self.client.force_authenticate(user=self.other)

        report = self.client.post(
            reverse('post-report', kwargs={'pk': self.post.pk})
        )
        self.assertEqual(report.status_code, status.HTTP_200_OK)

        hidden = self.client.get(self.detail_url)
        self.assertEqual(hidden.status_code, status.HTTP_404_NOT_FOUND)

        staff = make_user('staffuser', is_staff=True)
        self.client.force_authenticate(user=staff)

        visible = self.client.get(self.detail_url)
        self.assertEqual(visible.status_code, status.HTTP_200_OK)


class SupportCircleTests(APITestCase):

    def setUp(self):
        self.circle = SupportCircle.objects.create(
            name='Anxiety support',
            description='A circle.',
            category='anxiety',
            icon='heart',
        )
        self.join_url = reverse('circle-join', kwargs={'pk': self.circle.pk})

    def test_anonymous_user_cannot_join_a_circle(self):
        response = self.client.post(self.join_url)

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_member_can_join_a_circle(self):
        user = make_user('member')
        self.client.force_authenticate(user=user)

        response = self.client.post(self.join_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(self.circle.members.filter(id=user.id).exists())


# ============ BOOKINGS ============
class BookingTests(APITestCase):

    def setUp(self):
        self.user_one = make_user('clientone')
        self.user_two = make_user('clienttwo')
        self.psychologist = Psychologist.objects.create(
            name='Test Psychologist',
            specialty='Anxiety',
            biography='Bio.',
            consultation_fee=1000,
            experience_years=5,
        )
        self.slot = timezone.now() + timedelta(days=3)

    def book(self, user, start, minutes=60):
        self.client.force_authenticate(user=user)
        return self.client.post(
            reverse('booking-list'),
            {
                'booking_type': 'psychologist',
                'psychologist': self.psychologist.id,
                'scheduled_date': start.isoformat(),
                'duration_minutes': minutes,
                'session_type': 'video',
            },
            format='json',
        )

    def test_overlapping_booking_is_rejected(self):
        first = self.book(self.user_one, self.slot)
        overlap = self.book(self.user_two, self.slot + timedelta(minutes=30))

        self.assertEqual(first.status_code, status.HTTP_201_CREATED)
        self.assertEqual(overlap.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('scheduled_date', overlap.data)

    def test_back_to_back_booking_is_allowed(self):
        first = self.book(self.user_one, self.slot)
        next_slot = self.book(self.user_two, self.slot + timedelta(minutes=60))

        self.assertEqual(first.status_code, status.HTTP_201_CREATED)
        self.assertEqual(next_slot.status_code, status.HTTP_201_CREATED)

    def test_cancelling_a_booking_frees_the_slot(self):
        first = self.book(self.user_one, self.slot)
        self.assertEqual(first.status_code, status.HTTP_201_CREATED)

        self.client.force_authenticate(user=self.user_one)
        cancel = self.client.post(
            reverse('booking-cancel', kwargs={'pk': first.data['id']})
        )
        self.assertEqual(cancel.status_code, status.HTTP_200_OK)
        self.assertEqual(cancel.data['status'], 'cancelled')

        retry = self.book(self.user_two, self.slot + timedelta(minutes=30))
        self.assertEqual(retry.status_code, status.HTTP_201_CREATED)

    def test_ai_booking_endpoint_rejects_a_taken_slot(self):
        Booking.objects.create(
            user=self.user_one,
            booking_type='psychologist',
            psychologist=self.psychologist,
            scheduled_date=self.slot,
            duration_minutes=60,
            status='confirmed',
        )

        self.client.force_authenticate(user=self.user_two)
        response = self.client.post(
            reverse('ai-book-psychologist'),
            {
                'psychologist_id': self.psychologist.id,
                'scheduled_date': self.slot.isoformat(),
                'duration_minutes': 60,
                'session_type': 'video',
            },
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_409_CONFLICT)

    def test_ai_booking_endpoint_rejects_a_bad_psychologist_id(self):
        self.client.force_authenticate(user=self.user_one)
        response = self.client.post(
            reverse('ai-book-psychologist'),
            {
                'psychologist_id': 'abc',
                'scheduled_date': self.slot.isoformat(),
                'duration_minutes': 60,
            },
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)


# ============ AI SAFETY ============
class CrisisDetectionTests(APITestCase):

    def test_detects_crisis_language_in_english_and_swahili(self):
        messages = [
            'I want to kill myself',
            "I don't want to be here anymore",
            'I keep thinking about suicide',
            'I have been cutting myself',
            'nataka kufa',
            'nimechoka na maisha',
            'Sitaki kuishi tena',
        ]

        for text in messages:
            with self.subTest(text=text):
                self.assertTrue(is_crisis_message(text))

    def test_normal_messages_are_not_flagged(self):
        messages = [
            'I had a good day today',
            'I am feeling a bit stressed about exams',
            'Ninafurahi leo',
        ]

        for text in messages:
            with self.subTest(text=text):
                self.assertFalse(is_crisis_message(text))

    def test_chat_returns_crisis_help_without_calling_the_ai(self):
        user = make_user('chatuser')
        self.client.force_authenticate(user=user)

        for text in ['I want to kill myself', 'nataka kufa']:
            with self.subTest(text=text):
                response = self.client.post(
                    reverse('ai-chat'), {'message': text}, format='json'
                )

                self.assertEqual(response.status_code, status.HTTP_200_OK)
                self.assertTrue(response.data['safety_response'])
                self.assertIn('999', response.data['message'])
                self.assertTrue(
                    response.data['crisis_resources']['helplines']
                )