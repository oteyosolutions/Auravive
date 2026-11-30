from django.urls import path, include
from rest_framework.routers import DefaultRouter

from . import views
from . import ai_views


router = DefaultRouter()

router.register(r'moods', views.MoodViewSet, basename='mood')
router.register(r'journals', views.JournalEntryViewSet, basename='journal')
router.register(r'goals', views.GoalViewSet, basename='goal')
router.register(r'mindfulness', views.MindfulnessActivityViewSet, basename='mindfulness')
router.register(r'mindfulness-sessions', views.MindfulnessSessionViewSet, basename='mindfulness-session')
router.register(r'posts', views.CommunityPostViewSet, basename='post')
router.register(r'circles', views.SupportCircleViewSet, basename='circle')
router.register(r'resources', views.ResourceViewSet, basename='resource')
router.register(r'courses', views.CourseViewSet, basename='course')
router.register(r'psychologists', views.PsychologistViewSet, basename='psychologist')
router.register(r'bookings', views.BookingViewSet, basename='booking')


urlpatterns = [
    path('', include(router.urls)),

    path(
        'ai/chat/',
        ai_views.AIChatView.as_view(),
        name='ai-chat'
    ),

    path(
        'ai/sessions/',
        ai_views.AISessionListCreateView.as_view(),
        name='ai-sessions'
    ),

    path(
        'ai/sessions/<int:session_id>/messages/',
        ai_views.AISessionMessagesView.as_view(),
        name='ai-session-messages'
    ),

    path(
        'ai/sessions/<int:session_id>/',
        ai_views.AISessionDetailView.as_view(),
        name='ai-session-detail'
    ),

    path(
        'ai/book-psychologist/',
        ai_views.AIBookPsychologistView.as_view(),
        name='ai-book-psychologist'
    ),
]