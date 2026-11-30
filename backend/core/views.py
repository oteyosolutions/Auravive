from django.db.models import Avg, Case, F, IntegerField, Value, When
from django.utils import timezone
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response

from .models import (
    Booking,
    CommunityPost,
    Course,
    CourseLesson,
    EnrollmentProgress,
    Goal,
    JournalEntry,
    MindfulnessActivity,
    MindfulnessSession,
    Mood,
    Psychologist,
    Resource,
    SupportCircle,
)
from .permissions import IsOwnerOrReadOnly
from .serializers import (
    BookingSerializer,
    CommentSerializer,
    CommunityPostSerializer,
    CourseSerializer,
    EnrollmentProgressSerializer,
    GoalProgressSerializer,
    GoalSerializer,
    JournalEntrySerializer,
    MindfulnessActivitySerializer,
    MindfulnessSessionSerializer,
    MoodSerializer,
    PsychologistSerializer,
    ResourceSerializer,
    SupportCircleSerializer,
)

MOOD_SCORES = {'amazing': 5, 'good': 4, 'okay': 3, 'bad': 2, 'awful': 1}


class MoodViewSet(viewsets.ModelViewSet):
    serializer_class = MoodSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['mood_type', 'date']
    ordering_fields = ['date', 'time']

    def get_queryset(self):
        return Mood.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    @action(detail=False, methods=['get'])
    def stats(self, request):
        moods = self.get_queryset()

        return Response({
            'total': moods.count(),
            'recent': list(moods[:5].values('mood_type', 'date')),
            'avg_mood': self.get_avg_mood(moods),
        })

    def get_avg_mood(self, moods):
        score = Case(
            *[When(mood_type=name, then=Value(value))
              for name, value in MOOD_SCORES.items()],
            default=Value(0),
            output_field=IntegerField(),
        )
        average = moods.aggregate(avg=Avg(score))['avg']

        return round(average, 1) if average else 0


class JournalEntryViewSet(viewsets.ModelViewSet):
    serializer_class = JournalEntrySerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['category', 'entry_date']
    search_fields = ['title', 'content']
    ordering_fields = ['entry_date', 'created_at']

    def get_queryset(self):
        return JournalEntry.objects.filter(
            user=self.request.user
        ).select_related('category')

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class GoalViewSet(viewsets.ModelViewSet):
    serializer_class = GoalSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['status']
    ordering_fields = ['created_at', 'target_date']

    def get_queryset(self):
        return Goal.objects.filter(
            user=self.request.user
        ).prefetch_related('progress')

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    @action(detail=True, methods=['post'])
    def mark_complete(self, request, pk=None):
        goal = self.get_object()
        goal.status = 'completed'
        goal.completed_date = timezone.localdate()
        goal.save(update_fields=['status', 'completed_date', 'updated_at'])
        return Response({'status': 'goal completed'})

    @action(detail=True, methods=['post'])
    def add_progress(self, request, pk=None):
        goal = self.get_object()
        serializer = GoalProgressSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(goal=goal)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class MindfulnessActivityViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = MindfulnessActivity.objects.all()
    serializer_class = MindfulnessActivitySerializer
    permission_classes = [permissions.AllowAny]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['activity_type', 'is_premium']
    search_fields = ['name', 'description']

    @action(detail=False, methods=['get'])
    def recent(self, request):
        activities = self.get_queryset()[:5]
        serializer = self.get_serializer(activities, many=True)
        return Response(serializer.data)


class MindfulnessSessionViewSet(viewsets.ModelViewSet):
    serializer_class = MindfulnessSessionSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return MindfulnessSession.objects.filter(
            user=self.request.user
        ).select_related('activity')

    def perform_create(self, serializer):
        activity = serializer.validated_data['activity']

        if activity.is_premium and not self.request.user.is_premium:
            raise PermissionDenied(
                'A premium subscription is required for this activity.'
            )

        serializer.save(user=self.request.user)


class CommunityPostViewSet(viewsets.ModelViewSet):
    serializer_class = CommunityPostSerializer
    permission_classes = [permissions.IsAuthenticated, IsOwnerOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['content']
    ordering_fields = ['created_at', 'shares']

    def get_queryset(self):
        queryset = CommunityPost.objects.select_related('user').prefetch_related(
            'likes', 'comments__user'
        )

        # Posts reported by members stay hidden until staff review them.
        if not self.request.user.is_staff:
            queryset = queryset.filter(is_flagged=False)

        return queryset

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    @action(detail=False, methods=['get'])
    def recent(self, request):
        posts = self.get_queryset()[:5]
        serializer = self.get_serializer(posts, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['post'])
    def like(self, request, pk=None):
        post = self.get_object()
        user = request.user

        if post.likes.filter(id=user.id).exists():
            post.likes.remove(user)
            liked = False
        else:
            post.likes.add(user)
            liked = True

        return Response({'liked': liked, 'likes_count': post.likes.count()})

    @action(detail=True, methods=['post'])
    def comment(self, request, pk=None):
        post = self.get_object()
        serializer = CommentSerializer(
            data=request.data,
            context=self.get_serializer_context()
        )
        serializer.is_valid(raise_exception=True)
        serializer.save(post=post, user=request.user)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def report(self, request, pk=None):
        post = self.get_object()

        if post.user_id == request.user.id:
            return Response(
                {'detail': 'You cannot report your own post.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        post.is_flagged = True
        post.save(update_fields=['is_flagged', 'updated_at'])

        return Response({
            'detail': 'Thank you. This post has been sent for review.'
        })


class SupportCircleViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = SupportCircle.objects.filter(is_active=True)
    serializer_class = SupportCircleSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['category']
    search_fields = ['name', 'description']

    def get_permissions(self):
        if self.action in ('join', 'leave'):
            return [permissions.IsAuthenticated()]

        return [permissions.AllowAny()]

    @action(detail=True, methods=['post'])
    def join(self, request, pk=None):
        circle = self.get_object()

        if not circle.members.filter(id=request.user.id).exists():
            circle.members.add(request.user)

        return Response({'status': 'joined successfully'})

    @action(detail=True, methods=['post'])
    def leave(self, request, pk=None):
        circle = self.get_object()

        if circle.members.filter(id=request.user.id).exists():
            circle.members.remove(request.user)

        return Response({'status': 'left successfully'})


class ResourceViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Resource.objects.select_related('category').prefetch_related('likes')
    serializer_class = ResourceSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['category', 'is_premium', 'tags']
    search_fields = ['title', 'description', 'author']

    def get_permissions(self):
        if self.action == 'like':
            return [permissions.IsAuthenticated()]

        return [permissions.AllowAny()]

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()

        # Atomic increment, so simultaneous visitors are all counted.
        Resource.objects.filter(pk=instance.pk).update(views=F('views') + 1)
        instance.refresh_from_db(fields=['views'])

        serializer = self.get_serializer(instance)
        return Response(serializer.data)

    @action(detail=True, methods=['post'])
    def like(self, request, pk=None):
        resource = self.get_object()
        user = request.user

        if resource.likes.filter(id=user.id).exists():
            resource.likes.remove(user)
            liked = False
        else:
            resource.likes.add(user)
            liked = True

        return Response({'liked': liked, 'likes_count': resource.likes.count()})


class CourseViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Course.objects.prefetch_related('lessons')
    serializer_class = CourseSerializer
    permission_classes = [permissions.AllowAny]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['is_premium']
    search_fields = ['title', 'description', 'instructor']

    def get_permissions(self):
        protected_actions = [
            'enroll',
            'unenroll',
            'enrolled',
            'progress',
            'lesson_progress',
        ]

        if self.action in protected_actions:
            return [permissions.IsAuthenticated()]

        return [permissions.AllowAny()]

    @action(detail=True, methods=['post'])
    def enroll(self, request, pk=None):
        course = self.get_object()

        if course.is_premium and not request.user.is_premium:
            return Response(
                {'detail': 'A premium subscription is required.'},
                status=status.HTTP_403_FORBIDDEN
            )

        course.enrolled.add(request.user)

        return Response({'status': 'enrolled successfully'})

    @action(detail=True, methods=['post'])
    def unenroll(self, request, pk=None):
        course = self.get_object()
        course.enrolled.remove(request.user)

        return Response({'status': 'unenrolled successfully'})

    @action(detail=False, methods=['get'])
    def enrolled(self, request):
        courses = Course.objects.filter(
            enrolled=request.user
        ).prefetch_related('lessons').distinct()

        serializer = self.get_serializer(courses, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['get'])
    def progress(self, request, pk=None):
        course = self.get_object()

        if not course.enrolled.filter(id=request.user.id).exists():
            return Response(
                {'detail': 'You are not enrolled in this course.'},
                status=status.HTTP_403_FORBIDDEN
            )

        total = course.lessons.count()

        completed = EnrollmentProgress.objects.filter(
            user=request.user,
            course=course,
            is_completed=True
        ).count()

        percentage = round((completed / total) * 100) if total else 0

        return Response({
            'course_id': course.id,
            'total_lessons': total,
            'completed_lessons': completed,
            'progress_percentage': percentage,
        })

    @action(
        detail=True,
        methods=['post'],
        url_path=r'lessons/(?P<lesson_id>[^/.]+)/progress'
    )
    def lesson_progress(self, request, pk=None, lesson_id=None):
        course = self.get_object()

        try:
            lesson = CourseLesson.objects.get(
                id=lesson_id,
                course=course
            )
        except (CourseLesson.DoesNotExist, ValueError):
            return Response(
                {'detail': 'Lesson not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        is_enrolled = course.enrolled.filter(
            id=request.user.id
        ).exists()

        if not is_enrolled and not lesson.is_free:
            return Response(
                {'detail': 'Enroll in this course to access this lesson.'},
                status=status.HTTP_403_FORBIDDEN
            )

        if (
            course.is_premium
            and not request.user.is_premium
            and not lesson.is_free
        ):
            return Response(
                {'detail': 'A premium subscription is required.'},
                status=status.HTTP_403_FORBIDDEN
            )

        is_completed = request.data.get('is_completed', True)

        if not isinstance(is_completed, bool):
            return Response(
                {'detail': 'is_completed must be true or false.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        progress, created = EnrollmentProgress.objects.update_or_create(
            user=request.user,
            course=course,
            lesson=lesson,
            defaults={
                'is_completed': is_completed,
                'completed_at': timezone.now() if is_completed else None,
            }
        )

        serializer = EnrollmentProgressSerializer(progress)

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK
        )


class PsychologistViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Psychologist.objects.filter(is_available=True)
    serializer_class = PsychologistSerializer
    permission_classes = [permissions.AllowAny]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['specialty', 'is_available']
    search_fields = ['name', 'specialty']


class BookingViewSet(viewsets.ModelViewSet):
    serializer_class = BookingSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['booking_type', 'status', 'scheduled_date']
    ordering_fields = ['scheduled_date', 'created_at']

    def get_queryset(self):
        return Booking.objects.filter(
            user=self.request.user
        ).select_related('psychologist', 'user')

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    @action(detail=True, methods=['post'])
    def cancel(self, request, pk=None):
        booking = self.get_object()

        if booking.status in ('completed', 'cancelled'):
            return Response(
                {'detail': 'This booking can no longer be cancelled.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        booking.status = 'cancelled'
        booking.save(update_fields=['status', 'updated_at'])

        return Response(self.get_serializer(booking).data)