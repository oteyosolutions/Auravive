from django.contrib import admin

from .models import (
    Booking,
    Comment,
    CommunityPost,
    Course,
    CourseLesson,
    JournalCategory,
    MindfulnessActivity,
    Psychologist,
    Resource,
    ResourceCategory,
    SupportCircle,
)

# PRIVACY NOTE: moods, journal entries, goals, mindfulness sessions and AI
# chats are deliberately NOT registered here. They are users' private mental
# health data, and staff should not be able to browse them.


# ============ ADMIN ACTIONS ============
@admin.action(description='Approve selected posts (make them visible again)')
def approve_posts(modeladmin, request, queryset):
    queryset.update(is_flagged=False)


@admin.action(description='Hide selected posts')
def hide_posts(modeladmin, request, queryset):
    queryset.update(is_flagged=True)


@admin.action(description='Mark selected pending bookings as confirmed')
def mark_confirmed(modeladmin, request, queryset):
    queryset.filter(status='pending').update(status='confirmed')


@admin.action(description='Mark selected bookings as completed')
def mark_completed(modeladmin, request, queryset):
    queryset.filter(status='confirmed').update(status='completed')


@admin.action(description='Cancel selected bookings')
def mark_cancelled(modeladmin, request, queryset):
    queryset.exclude(status__in=['completed', 'cancelled']).update(
        status='cancelled'
    )


# ============ PROFESSIONALS AND BOOKINGS ============
@admin.register(Psychologist)
class PsychologistAdmin(admin.ModelAdmin):
    list_display = (
        'name', 'specialty', 'experience_years',
        'consultation_fee', 'rating', 'is_available',
    )
    list_editable = ('is_available',)
    list_filter = ('is_available', 'specialty')
    search_fields = ('name', 'specialty')


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = (
        'user', 'booking_type', 'psychologist', 'scheduled_date',
        'duration_minutes', 'status', 'payment_status', 'amount_paid',
    )
    list_filter = ('status', 'payment_status', 'booking_type', 'session_type')
    search_fields = ('user__email', 'psychologist__name')
    date_hierarchy = 'scheduled_date'
    raw_id_fields = ('user', 'psychologist')
    list_select_related = ('user', 'psychologist')
    readonly_fields = ('created_at', 'updated_at')
    actions = [mark_confirmed, mark_completed, mark_cancelled]


# ============ COMMUNITY MODERATION ============
@admin.register(CommunityPost)
class CommunityPostAdmin(admin.ModelAdmin):
    list_display = ('short_content', 'user', 'is_flagged', 'created_at')
    list_filter = ('is_flagged', 'created_at')
    search_fields = ('content', 'user__email')
    ordering = ('-is_flagged', '-created_at')
    raw_id_fields = ('user',)
    exclude = ('likes',)
    list_select_related = ('user',)
    actions = [approve_posts, hide_posts]

    @admin.display(description='Post')
    def short_content(self, obj):
        if len(obj.content) > 80:
            return obj.content[:80] + '...'
        return obj.content


@admin.register(Comment)
class CommentAdmin(admin.ModelAdmin):
    list_display = ('short_content', 'user', 'post', 'created_at')
    search_fields = ('content', 'user__email')
    raw_id_fields = ('user', 'post')
    list_select_related = ('user', 'post')

    @admin.display(description='Comment')
    def short_content(self, obj):
        if len(obj.content) > 80:
            return obj.content[:80] + '...'
        return obj.content


@admin.register(SupportCircle)
class SupportCircleAdmin(admin.ModelAdmin):
    list_display = ('name', 'category', 'is_active', 'member_count')
    list_filter = ('is_active', 'category')
    search_fields = ('name', 'description')
    raw_id_fields = ('created_by',)
    exclude = ('members',)

    @admin.display(description='Members')
    def member_count(self, obj):
        return obj.members.count()


# ============ LEARNING CONTENT ============
class CourseLessonInline(admin.StackedInline):
    model = CourseLesson
    extra = 0
    ordering = ('order',)
    fields = ('order', 'title', 'duration', 'is_free', 'video_url', 'content')


@admin.register(Course)
class CourseAdmin(admin.ModelAdmin):
    list_display = ('title', 'instructor', 'is_premium', 'duration', 'created_at')
    list_filter = ('is_premium',)
    search_fields = ('title', 'instructor')
    exclude = ('enrolled', 'lessons_count')
    inlines = [CourseLessonInline]


@admin.register(Resource)
class ResourceAdmin(admin.ModelAdmin):
    list_display = ('title', 'category', 'is_premium', 'views', 'created_at')
    list_filter = ('category', 'is_premium')
    search_fields = ('title', 'author', 'tags')
    exclude = ('likes',)
    readonly_fields = ('views', 'created_at', 'updated_at')


@admin.register(MindfulnessActivity)
class MindfulnessActivityAdmin(admin.ModelAdmin):
    list_display = ('name', 'activity_type', 'duration', 'is_premium')
    list_filter = ('activity_type', 'is_premium')
    search_fields = ('name', 'description')


admin.site.register(ResourceCategory)
admin.site.register(JournalCategory)