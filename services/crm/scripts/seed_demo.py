"""Seeds a few sample passengers, a booking and one social lead so the CRM
isn't empty on first run.

Run inside the crm service container:
    docker compose exec crm python scripts/seed_demo.py
"""
import asyncio
import os
import sys
from datetime import date, datetime, timezone

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.db import AsyncSessionLocal, init_db
from app.models.booking_interest import BookingInterest
from app.models.passenger import LoyaltyTier, Passenger, PassengerSource, PassengerStage
from app.models.social_lead import SocialLead, SocialLeadIntent


async def main():
    await init_db()
    async with AsyncSessionLocal() as db:
        amina = Passenger(
            name="Amina Yusuf", email="amina.yusuf@example.com", phone="+254712345678",
            nationality="Kenyan", loyalty_tier=LoyaltyTier.GOLD, preferred_route="Nairobi - Mombasa",
            stage=PassengerStage.BOOKED, source=PassengerSource.MANUAL, country="Kenya",
        )
        db.add(amina)
        await db.flush()
        db.add(BookingInterest(
            passenger_id=amina.id, origin="Nairobi", destination="Mombasa",
            travel_date=date(2026, 12, 20), pax_count=2, status="booked", fare_quoted=14500, currency="KES",
        ))

        db.add(Passenger(
            name="James Otieno", email="james.otieno@example.com", loyalty_tier=LoyaltyTier.NONE,
            preferred_route="Nairobi - Lamu", stage=PassengerStage.INQUIRY, source=PassengerSource.MANUAL,
            country="Kenya",
        ))

        db.add(SocialLead(
            platform="instagram", kind="comment", author_name="sandra_k",
            author_handle="sandra_k", message="How much is a return ticket to Malindi this weekend?",
            post_context="Malindi getaway post", route_interest="Nairobi - Malindi",
            is_lead=True, intent=SocialLeadIntent.HOT, confidence=86.0,
            ai_summary="Asked for a price and a specific travel window — ready to book.",
            detected_at=datetime.now(timezone.utc), last_message_at=datetime.now(timezone.utc),
        ))

        await db.commit()
    print("Seeded demo CRM data.")


if __name__ == "__main__":
    asyncio.run(main())
