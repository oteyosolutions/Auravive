import os
from datetime import timedelta

from django.utils import timezone
from rest_framework import serializers

from .models import (
    AIChatMessage,
    AIChatSession,
    Booking,
    Comment,
    CommunityPost,
    Course,
    CourseLesson,
    EnrollmentProgress,
    Goal,
    GoalProgress,
    JournalCategory,
    JournalEntry,
    MindfulnessActivity,
    MindfulnessSession,
    Mood,
    Psychologist,
    Resource,
    ResourceCategory,
    SupportCircle,
)

# ============ HELPERS ============
VIDEO_EXTENSIONS = {'.mp4', '.mov', '.webm'}
AUDIO_EXTENSIONS = {'.mp3', '.wav', '.m4a', '.ogg'}
MAX_IMAGE_MB = 5
MAX_AUDIO_MB = 20
MAX_VIDEO_MB = 50


def check_upload(file, allowed_extensions, max_mb, label):
    """Reject files that are the wrong type or too large."""
    if not file:
        return file

    if allowed_extensions:
        extension = os.path.splitext(file.name)[1].lower()
        if extension not in allowed_extensions:
            allowed = ', '.join(sorted(allowed_extensions))
            raise serializers.ValidationError(
                f"Unsupported {label} format. Allowed: {allowed}."
            )

    if file.size > max_mb * 1024 * 1024:
        raise serializers.ValidationError(
            f"The {label} must be smaller than {max_mb} MB."
        )

    return file


def user_has_premium(request):
    user = getattr(request, 'user', None)

    if not user or not user.is_authenticated:
        return False

    return bool(user.is_staff or getattr(user, 'is_premium', False))


# ============ MOOD SERIALIZERS ============
class MoodSerializer(serializers.ModelSerializer):
    class Meta:
        model = Mood
        fields = ['id', 'mood_type', 'note', 'date', 'time', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']


# ============ JOURNAL SERIALIZERS ============
class JournalCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = JournalCategory
        fields = ['id', 'name', 'description', 'icon']


class JournalEntrySerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)

    class Meta:
        model = JournalEntry
        fields = [
            'id', 'category', 'category_name', 'title', 'content',
            'image', 'video', 'audio', 'entry_date', 'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def validate_image(self, value):
        return check_upload(value, None, MAX_IMAGE_MB, 'image')

    def validate_video(self, value):
        return check_upload(value, VIDEO_EXTENSIONS, MAX_VIDEO_MB, 'video')

    def validate_audio(self, value):
        return check_upload(value, AUDIO_EXTENSIONS, MAX_AUDIO_MB, 'audio file')


# ============ GOAL SERIALIZERS ============
class GoalProgressSerializer(serializers.ModelSerializer):
    class Meta:
        model = GoalProgress
        fields = ['id', 'progress_percentage', 'note', 'created_at']
        read_only_fields = ['id', 'created_at']

    def validate_progress_percentage(self, value):
        if value < 0 or value > 100:
            raise serializers.ValidationError(
                "Progress must be between 0 and 100."
            )
        return value


class GoalSerializer(serializers.ModelSerializer):
    progress = GoalProgressSerializer(many=True, read_only=True)
    progress_percentage = serializers.SerializerMethodField()

    class Meta:
        model = Goal
        fields = [
            'id', 'title', 'description', 'status', 'target_date',
            'completed_date', 'progress', 'progress_percentage',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_progress_percentage(self, obj):
        # GoalProgress is ordered newest first, so the first item is the latest.
        entries = list(obj.progress.all())

        if entries:
            return entries[0].progress_percentage

        return 0


# ============ MINDFULNESS SERIALIZERS ============
class MindfulnessActivitySerializer(serializers.ModelSerializer):
    class Meta:
        model = MindfulnessActivity
        fields = [
            'id', 'name', 'activity_type', 'description', 'duration',
            'audio_url', 'video_url', 'guide_text', 'is_premium', 'thumbnail',
        ]

    def to_representation(self, instance):
        data = super().to_representation(instance)

        locked = instance.is_premium and not user_has_premium(
            self.context.get('request')
        )
        data['locked'] = locked

        if locked:
            data['audio_url'] = ''
            data['video_url'] = ''
            data['guide_text'] = ''

        return data


class MindfulnessSessionSerializer(serializers.ModelSerializer):
    class Meta:
        model = MindfulnessSession
        fields = [
            'id', 'activity', 'duration_completed', 'started_at',
            'completed_at', 'notes', 'is_completed', 'created_at',
        ]
        read_only_fields = ['id', 'created_at']

    def validate_duration_completed(self, value):
        if value < 0:
            raise serializers.ValidationError("Duration cannot be negative.")
        return value


# ============ COMMUNITY SERIALIZERS ============
class CommentSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source='user.full_name', read_only=True)
    user_avatar = serializers.ImageField(source='user.profile_picture', read_only=True)

    class Meta:
        model = Comment
        fields = ['id', 'user', 'user_name', 'user_avatar', 'content', 'created_at']
        read_only_fields = ['id', 'user', 'created_at']


class CommunityPostSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source='user.full_name', read_only=True)
    user_avatar = serializers.ImageField(source='user.profile_picture', read_only=True)
    likes_count = serializers.IntegerField(source='likes.count', read_only=True)
    comments = CommentSerializer(many=True, read_only=True)
    is_liked = serializers.SerializerMethodField()

    class Meta:
        model = CommunityPost
        fields = [
            'id', 'user', 'user_name', 'user_avatar', 'content', 'image',
            'video', 'likes_count', 'is_liked', 'shares', 'comments',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'user', 'shares', 'created_at', 'updated_at']

    def get_is_liked(self, obj):
        request = self.context.get('request')

        if request and request.user.is_authenticated:
            return any(liker.id == request.user.id for liker in obj.likes.all())

        return False

    def validate_image(self, value):
        return check_upload(value, None, MAX_IMAGE_MB, 'image')

    def validate_video(self, value):
        return check_upload(value, VIDEO_EXTENSIONS, MAX_VIDEO_MB, 'video')


class SupportCircleSerializer(serializers.ModelSerializer):
    members_count = serializers.IntegerField(source='members.count', read_only=True)

    class Meta:
        model = SupportCircle
        fields = [
            'id', 'name', 'description', 'category', 'icon',
            'members_count', 'is_active', 'created_at',
        ]
        read_only_fields = ['id', 'created_at']


# ============ RESOURCE SERIALIZERS ============
class ResourceCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = ResourceCategory
        fields = ['id', 'name', 'description', 'icon']


class ResourceSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    likes_count = serializers.IntegerField(source='likes.count', read_only=True)
    is_liked = serializers.SerializerMethodField()

    class Meta:
        model = Resource
        fields = [
            'id', 'title', 'category', 'category_name', 'description',
            'content_url', 'content_text', 'thumbnail', 'author',
            'summary', 'review', 'purchase_url', 'price', 'is_premium',
            'tags', 'views', 'likes_count', 'is_liked', 'created_at',
        ]
        read_only_fields = ['id', 'created_at', 'views']

    def get_is_liked(self, obj):
        request = self.context.get('request')

        if request and request.user.is_authenticated:
            return any(liker.id == request.user.id for liker in obj.likes.all())

        return False

    def to_representation(self, instance):
        data = super().to_representation(instance)

        locked = instance.is_premium and not user_has_premium(
            self.context.get('request')
        )
        data['locked'] = locked

        if locked:
            data['content_url'] = ''
            data['content_text'] = ''

        return data


# ============ COURSE SERIALIZERS ============
class CourseLessonSerializer(serializers.ModelSerializer):
    class Meta:
        model = CourseLesson
        fields = [
            'id', 'title', 'content', 'video_url',
            'duration', 'order', 'is_free',
        ]


class CourseSerializer(serializers.ModelSerializer):
    lessons = serializers.SerializerMethodField()
    lessons_count = serializers.SerializerMethodField()
    enrolled_count = serializers.IntegerField(
        source='enrolled.count',
        read_only=True
    )
    is_enrolled = serializers.SerializerMethodField()
    progress_percentage = serializers.SerializerMethodField()

    class Meta:
        model = Course
        fields = [
            'id', 'title', 'description', 'instructor', 'thumbnail',
            'is_premium', 'duration', 'lessons_count', 'lessons',
            'enrolled_count', 'is_enrolled', 'progress_percentage',
            'created_at',
        ]
        read_only_fields = ['id', 'created_at']

    def _current_user(self):
        request = self.context.get('request')
        user = getattr(request, 'user', None)

        if user is not None and user.is_authenticated:
            return user

        return None

    def get_lessons_count(self, obj):
        return len(obj.lessons.all())

    def get_is_enrolled(self, obj):
        user = self._current_user()

        if not user:
            return False

        return obj.enrolled.filter(id=user.id).exists()

    def get_lessons(self, obj):
        user = self._current_user()
        enrolled = self.get_is_enrolled(obj)
        premium_ok = bool(user and (user.is_staff or user.is_premium))
        full_access = enrolled and (premium_ok or not obj.is_premium)

        lessons = list(obj.lessons.all())
        items = CourseLessonSerializer(
            lessons, many=True, context=self.context
        ).data

        for lesson, item in zip(lessons, items):
            locked = not (lesson.is_free or full_access)
            item['locked'] = locked

            if locked:
                item['content'] = ''
                item['video_url'] = ''

        return items

    def get_progress_percentage(self, obj):
        user = self._current_user()

        if not user:
            return 0

        total = len(obj.lessons.all())

        if total == 0:
            return 0

        completed = EnrollmentProgress.objects.filter(
            user=user,
            course=obj,
            is_completed=True
        ).count()

        return round((completed / total) * 100)


class EnrollmentProgressSerializer(serializers.ModelSerializer):
    class Meta:
        model = EnrollmentProgress
        fields = [
            'id', 'lesson', 'is_completed',
            'completed_at', 'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


# ============ BOOKING SERIALIZERS ============
class PsychologistSerializer(serializers.ModelSerializer):
    class Meta:
        model = Psychologist
        fields = [
            'id', 'name', 'specialty', 'biography', 'profile_picture',
            'rating', 'reviews_count', 'is_available', 'consultation_fee',
            'experience_years',
        ]


class BookingSerializer(serializers.ModelSerializer):
    psychologist_name = serializers.CharField(
        source='psychologist.name',
        read_only=True
    )
    user_name = serializers.CharField(
        source='user.full_name',
        read_only=True
    )

    class Meta:
        model = Booking
        fields = [
            'id',
            'booking_type',
            'psychologist',
            'psychologist_name',
            'trainer_name',
            'trainer_specialty',
            'scheduled_date',
            'duration_minutes',
            'session_type',
            'notes',
            'status',
            'is_virtual',
            'amount_paid',
            'payment_status',
            'rating',
            'feedback',
            'user_name',
            'created_at',
            'updated_at',
        ]
        read_only_fields = [
            'id',
            'status',
            'amount_paid',
            'payment_status',
            'rating',
            'feedback',
            'user_name',
            'created_at',
            'updated_at',
        ]

    def validate_duration_minutes(self, value):
        if value < 15 or value > 180:
            raise serializers.ValidationError(
                "Duration must be between 15 and 180 minutes."
            )
        return value

    def validate_scheduled_date(self, value):
        if value <= timezone.now():
            raise serializers.ValidationError(
                "Booking must be scheduled in the future."
            )
        return value

    def _check_conflict(self, psychologist, start, minutes):
        end = start + timedelta(minutes=minutes)

        # No booking is longer than 180 minutes, so only look at bookings
        # that started within that window before this one.
        nearby = Booking.objects.filter(
            psychologist=psychologist,
            status__in=['pending', 'confirmed', 'rescheduled'],
            scheduled_date__gte=start - timedelta(minutes=180),
            scheduled_date__lt=end,
        )

        if self.instance:
            nearby = nearby.exclude(pk=self.instance.pk)

        for other in nearby:
            other_end = other.scheduled_date + timedelta(
                minutes=other.duration_minutes
            )

            if other.scheduled_date < end and other_end > start:
                raise serializers.ValidationError({
                    'scheduled_date': (
                        'This time slot is already booked. '
                        'Please choose another time.'
                    )
                })

    def validate(self, attrs):
        booking_type = attrs.get(
            'booking_type',
            getattr(self.instance, 'booking_type', None)
        )

        psychologist = attrs.get(
            'psychologist',
            getattr(self.instance, 'psychologist', None)
        )

        if booking_type == 'psychologist':
            if not psychologist:
                raise serializers.ValidationError({
                    'psychologist': 'Please select a psychologist.'
                })

            if not psychologist.is_available:
                raise serializers.ValidationError({
                    'psychologist': 'This psychologist is unavailable.'
                })

            scheduled = attrs.get(
                'scheduled_date',
                getattr(self.instance, 'scheduled_date', None)
            )
            minutes = attrs.get(
                'duration_minutes',
                getattr(self.instance, 'duration_minutes', 60)
            )

            if scheduled:
                self._check_conflict(psychologist, scheduled, minutes)

        return attrs


# ============ AI COMPANION SERIALIZERS ============
class AIChatMessageSerializer(serializers.ModelSerializer):
    timestamp = serializers.DateTimeField(
        source='created_at',
        read_only=True
    )

    class Meta:
        model = AIChatMessage
        fields = [
            'id',
            'role',
            'content',
            'created_at',
            'timestamp',
        ]
        read_only_fields = [
            'id',
            'role',
            'content',
            'created_at',
            'timestamp',
        ]


class AIChatSessionSerializer(serializers.ModelSerializer):
    messages = AIChatMessageSerializer(many=True, read_only=True)
    message_count = serializers.IntegerField(
        source='messages.count',
        read_only=True
    )

    class Meta:
        model = AIChatSession
        fields = [
            'id',
            'title',
            'messages',
            'message_count',
            'created_at',
            'updated_at',
        ]
        read_only_fields = [
            'id',
            'messages',
            'message_count',
            'created_at',
            'updated_at',
        ]