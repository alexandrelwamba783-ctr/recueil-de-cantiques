from django.urls import path

from .views import AudioCantiqueVue, DetailCantiqueVue, ListeCantiquesVue

urlpatterns = [
    path("", ListeCantiquesVue.as_view(), name="liste-cantiques"),
    path("<int:pk>/", DetailCantiqueVue.as_view(), name="detail-cantique"),
    path("<int:pk>/audio/", AudioCantiqueVue.as_view(), name="audio-cantique"),
]
