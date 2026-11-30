from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIRequestFactory, force_authenticate

from .views import UserProfileView

User = get_user_model()


class ProfileSecurityTests(TestCase):
    def test_user_cannot_upgrade_their_own_plan(self):
        user = User.objects.create_user(
            username='freeuser',
            email='free@example.com',
            password='TestPassword123!',
        )

        request = APIRequestFactory().patch(
            '/profile/',
            {'plan_type': 'premium', 'bio': 'Hello there'},
            format='json',
        )
        force_authenticate(request, user=user)

        response = UserProfileView.as_view()(request)

        self.assertEqual(response.status_code, 200)

        user.refresh_from_db()
        self.assertEqual(user.plan_type, 'free')
        self.assertFalse(user.is_premium)
        # Normal profile fields still update.
        self.assertEqual(user.bio, 'Hello there')