from rest_framework import permissions


class IsOwnerOrReadOnly(permissions.BasePermission):
    """
    Authenticated users can read and interact (like, comment, report).
    Only the owner, or staff, can edit or delete the object itself.
    """

    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True

        if getattr(view, 'action', None) not in (
            'update', 'partial_update', 'destroy'
        ):
            return True

        return request.user.is_staff or obj.user_id == request.user.id