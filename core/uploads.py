import os
import uuid

from django.conf import settings
from django.core.files.storage import default_storage
from rest_framework import status
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp", "image/gif"}
VIDEO_TYPES = {"video/mp4", "video/webm", "video/quicktime"}
DOCUMENT_TYPES = {"application/pdf"}
ALLOWED_TYPES = IMAGE_TYPES | VIDEO_TYPES | DOCUMENT_TYPES
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".mp4", ".webm", ".mov", ".pdf"}


class UploadView(APIView):
    """
    Upload a file (room photo/video, payment proof) and get back its URL.
    Send multipart/form-data with a `file` field. Store the returned `url`
    in the room media or payment proof fields.
    """

    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        upload = request.FILES.get("file")
        if upload is None:
            return Response({"detail": "No file was sent. Use the 'file' field."}, status=status.HTTP_400_BAD_REQUEST)

        ext = os.path.splitext(upload.name)[1].lower()
        if upload.content_type not in ALLOWED_TYPES or ext not in ALLOWED_EXTENSIONS:
            return Response(
                {"detail": "Unsupported file type. Upload an image, a video (mp4, webm, mov) or a PDF."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        max_bytes = settings.MAX_UPLOAD_MB * 1024 * 1024
        if upload.size > max_bytes:
            return Response(
                {"detail": f"File is too large. The limit is {settings.MAX_UPLOAD_MB} MB."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        folder = "videos" if upload.content_type in VIDEO_TYPES else "documents" if upload.content_type in DOCUMENT_TYPES else "images"
        path = default_storage.save(f"uploads/{folder}/{uuid.uuid4().hex}{ext}", upload)
        url = request.build_absolute_uri(settings.MEDIA_URL + path)

        return Response(
            {
                "url": url,
                "name": upload.name,
                "size": upload.size,
                "content_type": upload.content_type,
            },
            status=status.HTTP_201_CREATED,
        )
