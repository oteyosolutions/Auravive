import logging
import re

from django.conf import settings
from django.utils import timezone
from django.utils.dateparse import parse_datetime

from groq import Groq, APIConnectionError, APIStatusError, RateLimitError

from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import (
    AIChatSession,
    AIChatMessage,
    Booking,
    Psychologist,
)
from .serializers import (
    AIChatSessionSerializer,
    AIChatMessageSerializer,
    BookingSerializer,
)

logger = logging.getLogger(__name__)


SYSTEM_PROMPT = """
You are Auravive AI Companion, a supportive emotional wellness assistant.

Your role:
- Listen with empathy and respect.
- Help users reflect on emotions and everyday challenges.
- Suggest practical, low-risk wellness activities.
- Encourage healthy coping strategies.
- Recommend professional support when appropriate.

Important boundaries:
- You are an AI assistant, not a doctor, therapist, or psychologist.
- Never diagnose mental or physical health conditions.
- Never prescribe medication or recommend changing medication.
- Never claim that a conversation is completely confidential.
- Never claim that a professional is licensed unless this has been verified.
- Do not pretend to have booked an appointment.
- Do not replace emergency or professional care.
- Do not shame, judge, or dismiss users.
- Ask one clear question at a time when clarification is needed.

If someone appears to be in immediate danger, encourage them to contact
local emergency services, visit the nearest emergency department, and
tell a trusted person who can stay with them.

Use warm, clear, natural language. Avoid unnecessarily long responses.
"""


CRISIS_PATTERNS = [
    r"\bkill myself\b",
    r"\bend my life\b",
    r"\bwant to die\b",
    r"\bi am going to suicide\b",
    r"\bi plan to suicide\b",
    r"\bhurt myself\b",
    r"\bself[- ]harm\b",
    r"\bsuicidal thoughts\b",
]


CRISIS_RESPONSE = (
    "I'm really sorry you're going through this. Thank you for telling me. "
    "Your safety matters, and you deserve support right now.\n\n"
    "If you might hurt yourself or are in immediate danger, please contact "
    "local emergency services or go to the nearest hospital emergency "
    "department now. If possible, tell someone you trust and ask them to "
    "stay with you. Move away from anything you might use to hurt yourself.\n\n"
    "Are you in immediate danger right now, or have you already hurt yourself?"
)


def is_crisis_message(message):
    text = message.lower()
    return any(re.search(pattern, text) for pattern in CRISIS_PATTERNS)


class AISessionListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        sessions = AIChatSession.objects.filter(user=request.user)
        serializer = AIChatSessionSerializer(sessions, many=True)
        return Response(serializer.data)

    def post(self, request):
        session = AIChatSession.objects.create(
            user=request.user,
            title="New conversation"
        )
        return Response(
            AIChatSessionSerializer(session).data,
            status=status.HTTP_201_CREATED
        )


class AISessionMessagesView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, session_id):
        session = AIChatSession.objects.filter(
            id=session_id,
            user=request.user
        ).first()

        if not session:
            return Response(
                {"error": "Conversation not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        messages = session.messages.all()
        return Response(
            AIChatMessageSerializer(messages, many=True).data
        )


class AISessionDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, session_id):
        session = AIChatSession.objects.filter(
            id=session_id,
            user=request.user
        ).first()

        if not session:
            return Response(
                {"error": "Conversation not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        session.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class AIChatView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        message = request.data.get("message", "")
        session_id = request.data.get("session_id")

        if not isinstance(message, str) or not message.strip():
            return Response(
                {"error": "Please enter a message."},
                status=status.HTTP_400_BAD_REQUEST
            )

        message = message.strip()

        if len(message) > 4000:
            return Response(
                {"error": "Message cannot exceed 4,000 characters."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if session_id:
            session = AIChatSession.objects.filter(
                id=session_id,
                user=request.user
            ).first()

            if not session:
                return Response(
                    {"error": "Conversation not found."},
                    status=status.HTTP_404_NOT_FOUND
                )
        else:
            session = AIChatSession.objects.create(
                user=request.user,
                title="New conversation"
            )

        # Immediate safety response for explicit high-risk messages.
        if is_crisis_message(message):
            user_message = AIChatMessage.objects.create(
                session=session,
                role="user",
                content=message
            )

            assistant_message = AIChatMessage.objects.create(
                session=session,
                role="assistant",
                content=CRISIS_RESPONSE
            )

            session.updated_at = timezone.now()
            session.save(update_fields=["updated_at"])

            return Response({
                "id": assistant_message.id,
                "message": assistant_message.content,
                "timestamp": assistant_message.created_at,
                "session_id": session.id,
                "suggestions": [],
                "needs_psychologist": False,
                "booking_context": None,
                "safety_response": True,
            })

        if not settings.GROQ_API_KEY:
            return Response(
                {"error": "AI service is not configured. Please try again later."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        # Retrieve recent conversation history.
        history = list(
            session.messages.order_by("-created_at")[:12]
        )
        history.reverse()

        groq_messages = [
            {"role": "system", "content": SYSTEM_PROMPT}
        ]

        for item in history:
            groq_messages.append({
                "role": item.role,
                "content": item.content
            })

        groq_messages.append({
            "role": "user",
            "content": message
        })

        try:
            client = Groq(api_key=settings.GROQ_API_KEY)

            completion = client.chat.completions.create(
                model=settings.GROQ_MODEL,
                messages=groq_messages,
                temperature=0.6,
                max_completion_tokens=800,
            )

            answer = completion.choices[0].message.content

            if not answer or not answer.strip():
                raise ValueError("The AI returned an empty response.")

        except RateLimitError:
            logger.warning("Groq rate limit reached.")
            return Response(
                {"error": "The AI service is busy. Please try again shortly."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        except APIConnectionError:
            logger.exception("Groq connection failed.")
            return Response(
                {"error": "Could not connect to the AI service."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        except APIStatusError:
            logger.exception("Groq returned an API error.")
            return Response(
                {"error": "The AI service could not process your request."},
                status=status.HTTP_502_BAD_GATEWAY
            )

        except Exception:
            logger.exception("Unexpected AI chat error.")
            return Response(
                {"error": "Something went wrong while generating a response."},
                status=status.HTTP_502_BAD_GATEWAY
            )

        # Save messages only after a successful AI response.
        AIChatMessage.objects.create(
            session=session,
            role="user",
            content=message
        )

        assistant_message = AIChatMessage.objects.create(
            session=session,
            role="assistant",
            content=answer.strip()
        )

        if session.title == "New conversation":
            session.title = message[:60]

        session.updated_at = timezone.now()
        session.save(update_fields=["title", "updated_at"])

        booking_intent = bool(re.search(
            r"\b(book|booking|appointment|schedule)\b.*"
            r"\b(psychologist|counsell?or|therapist|professional)\b"
            r"|\b(psychologist|counsell?or|therapist)\b.*"
            r"\b(book|appointment|schedule)\b",
            message.lower()
        ))

        return Response({
            "id": assistant_message.id,
            "message": assistant_message.content,
            "timestamp": assistant_message.created_at,
            "session_id": session.id,
            "suggestions": [
                "Help me understand these feelings",
                "Suggest a practical exercise",
                "What can I do next?"
            ],
            "needs_psychologist": booking_intent,
            "booking_context": message[:500] if booking_intent else None,
            "safety_response": False,
        })


class AIBookPsychologistView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        psychologist_id = request.data.get("psychologist_id")
        scheduled_date = request.data.get("scheduled_date")
        session_type = request.data.get("session_type", "video")
        duration = request.data.get("duration_minutes", 60)
        notes = request.data.get("notes", "")

        if session_type not in ["audio", "video"]:
            return Response(
                {"error": "Session type must be audio or video."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            duration = int(duration)
        except (TypeError, ValueError):
            return Response(
                {"error": "Invalid session duration."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if duration < 15 or duration > 180:
            return Response(
                {"error": "Session duration must be between 15 and 180 minutes."},
                status=status.HTTP_400_BAD_REQUEST
            )

        appointment_time = parse_datetime(str(scheduled_date or ""))

        if not appointment_time:
            return Response(
                {"error": "Please provide a valid appointment date and time."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if timezone.is_naive(appointment_time):
            return Response(
                {"error": "Appointment time must include a timezone."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if appointment_time <= timezone.now():
            return Response(
                {"error": "Appointment must be in the future."},
                status=status.HTTP_400_BAD_REQUEST
            )

        psychologist = Psychologist.objects.filter(
            id=psychologist_id,
            is_available=True
        ).first()

        if not psychologist:
            return Response(
                {"error": "This professional is unavailable."},
                status=status.HTTP_400_BAD_REQUEST
            )

        booking = Booking.objects.create(
            user=request.user,
            booking_type="psychologist",
            psychologist=psychologist,
            scheduled_date=appointment_time,
            duration_minutes=duration,
            session_type=session_type,
            notes=str(notes)[:2000],
            status="pending",
            is_virtual=True,
            amount_paid=0,
            payment_status="pending",
        )

        return Response(
            {
                "message": "Your booking request has been submitted. It is pending confirmation.",
                "booking": BookingSerializer(booking).data,
            },
            status=status.HTTP_201_CREATED
        )