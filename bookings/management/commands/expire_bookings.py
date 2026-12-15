from django.core.management.base import BaseCommand

from bookings.services import expire_overdue_bookings


class Command(BaseCommand):
    help = "Expire bookings whose payment window has passed and free their beds. Run from cron (e.g. every 15 minutes)."

    def handle(self, *args, **options):
        count = expire_overdue_bookings()
        self.stdout.write(self.style.SUCCESS(f"Expired {count} booking(s)."))
