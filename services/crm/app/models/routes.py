"""Skyward Airlines' real route network (from skywardairlines.com), used to
constrain BookingInterest.origin/destination choices in the UI rather than
free text — a "deal" in this CRM is a flight booking, so the route has to be
one Skyward actually flies."""

SKYWARD_DESTINATIONS = [
    "Nairobi",
    "Mombasa",
    "Dar es Salaam",
    "Garissa",
    "Vipingo Ridge",
    "Ukunda",
    "Malindi",
    "Lamu",
    "Lodwar",
    "Eldoret",
    "Migori",
    "Kitale",
]
