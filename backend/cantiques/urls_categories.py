from django.urls import path

from .views import DetailCategorieVue, ListeCategoriesVue

urlpatterns = [
    path("", ListeCategoriesVue.as_view(), name="liste-categories"),
    path("<int:pk>/", DetailCategorieVue.as_view(), name="detail-categorie"),
]
