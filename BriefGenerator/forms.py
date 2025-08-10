from django import forms
from .models import ContentBrief

class ContentBriefForm(forms.ModelForm):
    class Meta:
        model = ContentBrief
        fields = ['topic', 'target_audience', 'tone', 'word_count_target']
        widgets = {
            'topic': forms.TextInput(attrs={
                'class': 'form-input',
                'placeholder': 'e.g., Best JavaScript Frameworks for 2024',
                'required': True
            }),
            'target_audience': forms.TextInput(attrs={
                'class': 'form-input',
                'placeholder': 'e.g., Web developers, beginners'
            }),
            'tone': forms.Select(attrs={
                'class': 'form-select'
            }),
            'word_count_target': forms.NumberInput(attrs={
                'class': 'form-input',
                'min': '500',
                'max': '5000'
            })
        }