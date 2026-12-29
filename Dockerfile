FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1

WORKDIR /app

# Installed first so that code changes do not reinstall every package.
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# The key is only needed to load the settings here. It is not kept in the image.
RUN SECRET_KEY=build-only python manage.py collectstatic --noinput

# Run as an ordinary user that can only write to the uploads folder.
RUN useradd --create-home app && mkdir -p /data/media && chown -R app /data
USER app
ENV MEDIA_ROOT=/data/media

EXPOSE 8000

CMD ["gunicorn", "hostel_Back.wsgi", "--bind", "0.0.0.0:8000", "--workers", "2", "--threads", "4", "--timeout", "120", "--access-logfile", "-"]
