from django.db import models
from django.utils import timezone

class ContentBrief(models.Model):
    TONE_CHOICES = [
        ('professional', 'Professional'),
        ('casual', 'Casual'),
        ('friendly', 'Friendly'),
        ('authoritative', 'Authoritative'),
        ('conversational', 'Conversational'),
    ]
    
    topic = models.CharField(max_length=500)
    target_audience = models.CharField(max_length=300, blank=True)
    tone = models.CharField(max_length=20, choices=TONE_CHOICES, default='professional')
    keywords = models.TextField()
    headings = models.TextField()
    content_outline = models.TextField()
    meta_description = models.TextField()
    word_count_target = models.IntegerField(default=1500)
    created_at = models.DateTimeField(default=timezone.now)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"Brief for: {self.topic[:50]}..."