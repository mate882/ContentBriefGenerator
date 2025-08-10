from django.urls import path
from . import views

urlpatterns = [
    path('', views.index, name='index'),
    path('generate/', views.generate_brief, name='generate_brief'),
    path('brief/<int:brief_id>/', views.view_brief, name='view_brief'),
    path('export/<int:brief_id>/', views.export_pdf, name='export_pdf'),
]