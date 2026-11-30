import re

# ---------------------------------------------------------------------------
# Crisis support details shown to users in distress.
#
# IMPORTANT: confirm these numbers with the client before launch and update
# them here if they change. The AI chat reads everything from this file.
# ---------------------------------------------------------------------------

EMERGENCY_NUMBERS = "999 or 112"

CRISIS_HELP_LINES = [
    {
        "name": "Kenya Red Cross",
        "phone": "1199",
        "tel": "1199",
        "note": "Toll-free",
    },
    {
        "name": "Befrienders Kenya",
        "phone": "+254 722 178 177",
        "tel": "+254722178177",
        "note": "Free and confidential support",
    },
]


# ---------------------------------------------------------------------------
# Phrases that trigger the safety response instead of a normal AI reply.
# They are matched against lower-cased text. Add more as needed, and have a
# native speaker review the Swahili (and any Luo or Sheng) phrases.
# ---------------------------------------------------------------------------

_PATTERNS = (
    # English
    r"\bkill(?:ing)? my ?self\b",
    r"\bend(?:ing)? my (?:own )?life\b",
    r"\bend(?:ing)? it all\b",
    r"\btake my own life\b",
    r"\b(?:want|wanna|wish|wished) to die\b",
    r"\b(?:want|wanna) to be dead\b",
    r"\b(?:better|best) off (?:dead|without me)\b",
    r"\bno (?:reason|point) (?:to|in) (?:live|living|go on|going on|being alive)\b",
    r"\b(?:don'?t|do not|dont) want to (?:live|be alive|be here|exist)\b",
    r"\b(?:can'?t|cannot|cant) (?:go on|keep going)\b",
    r"\bsuicid(?:e|al)\b",
    r"\b(?:hurt|hurting|harm|harming|cut|cutting) my ?self\b",
    r"\bself[- ]?harm(?:ing)?\b",
    r"\b(?:take|taking|took) (?:an )?overdose\b",
    r"\boverdose on\b",

    # Swahili
    r"\b(?:nataka|ninataka|ningependa|natamani|nitataka) (?:kufa|kujiua|kujidhuru|kujiumiza)\b",
    r"\b(?:najiua|nitajiua|nijiue|ninajiua)\b",
    r"\bkujiua\b",
    r"\bkujidhuru\b",
    r"\bsitaki kuishi\b",
    r"\bsitaki kuendelea kuishi\b",
    r"\bnimechoka na maisha\b",
    r"\bmaisha hayana maana\b",
)

CRISIS_PATTERNS = [re.compile(pattern) for pattern in _PATTERNS]


def _normalise(text):
    text = text.lower()
    text = text.replace("\u2019", "'").replace("\u2018", "'")
    return re.sub(r"\s+", " ", text).strip()


def is_crisis_message(message):
    """Return True if the message contains language suggesting self-harm."""
    text = _normalise(message)
    return any(pattern.search(text) for pattern in CRISIS_PATTERNS)


def crisis_response_text():
    """The fixed reply shown instead of an AI-generated one."""
    help_lines = "\n".join(
        f"- {line['name']}: {line['phone']}" for line in CRISIS_HELP_LINES
    )

    return (
        "I'm really sorry you are carrying this much pain right now, and I'm "
        "glad you told me. Your safety matters.\n\n"
        "If you might act on these thoughts, or you are in immediate danger, "
        f"please call {EMERGENCY_NUMBERS} now or go to the nearest hospital "
        "emergency department. If you can, ask someone you trust to stay with "
        "you, and move away from anything you could use to hurt yourself.\n\n"
        "You can also talk to someone right now:\n"
        f"{help_lines}\n\n"
        "Are you safe right now? If I have misunderstood you, please tell me. "
        "I'm still here to listen."
    )