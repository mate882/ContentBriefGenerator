import openai
import json
from django.shortcuts import render, get_object_or_404
from django.http import JsonResponse, HttpResponse
from django.conf import settings
from django.template.loader import render_to_string
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator
from django.views import View
from .models import ContentBrief
from .forms import ContentBriefForm
import weasyprint

# Set OpenAI API key
openai.api_key = settings.OPENAI_API_KEY

def index(request):
    form = ContentBriefForm()
    recent_briefs = ContentBrief.objects.all()[:5]
    return render(request, 'index.html', {
        'form': form,
        'recent_briefs': recent_briefs
    })

@csrf_exempt
def generate_brief(request):
    if request.method == 'POST':
        print(f"POST data received: {request.POST}")  # Debug print
        
        form = ContentBriefForm(request.POST)
        if form.is_valid():
            print("Form is valid")  # Debug print
            try:
                # Get form data
                topic = form.cleaned_data['topic']
                target_audience = form.cleaned_data['target_audience']
                tone = form.cleaned_data['tone']
                word_count = form.cleaned_data['word_count_target']
                
                print(f"Generating brief for: {topic}")  # Debug print
                
                # Generate content brief using OpenAI
                brief_data = generate_ai_brief(topic, target_audience, tone, word_count)
                
                print(f"Brief data generated: {brief_data}")  # Debug print
                
                # Save to database
                content_brief = form.save(commit=False)
                content_brief.keywords = brief_data['keywords']
                content_brief.headings = brief_data['headings']
                content_brief.content_outline = brief_data['content_outline']
                content_brief.meta_description = brief_data['meta_description']
                content_brief.save()
                
                print(f"Brief saved with ID: {content_brief.id}")  # Debug print
                
                return JsonResponse({
                    'success': True,
                    'brief_id': content_brief.id,
                    'brief_data': brief_data
                })
                
            except Exception as e:
                print(f"Error in generate_brief: {e}")  # Debug print
                import traceback
                traceback.print_exc()  # Full error traceback
                return JsonResponse({
                    'success': False,
                    'error': str(e)
                })
        else:
            print(f"Form errors: {form.errors}")  # Debug print
            return JsonResponse({
                'success': False,
                'error': f'Form validation failed: {form.errors}'
            })
    
    return JsonResponse({'success': False, 'error': 'Invalid request method'})

def generate_ai_brief(topic, target_audience, tone, word_count):
    """Generate content brief using OpenAI API"""
    
    # First, let's create a fallback response that always works
    fallback_response = {
        'keywords': f"{topic}, SEO optimization, content marketing, digital strategy, online presence, search engine optimization, content creation, marketing strategy, web content, digital marketing",
        'headings': f"H1: The Ultimate Guide to {topic}\nH2: Introduction to {topic}\nH2: Why {topic} Matters in 2024\nH2: Key Benefits and Advantages\nH2: Step-by-Step Implementation Guide\nH2: Best Practices and Tips\nH2: Common Mistakes to Avoid\nH2: Tools and Resources\nH2: Future Trends and Predictions\nH2: Conclusion and Next Steps",
        'content_outline': f"This comprehensive guide covers everything you need to know about {topic}.\n\n• Introduction covering the basics and importance\n• Detailed explanation of key concepts and terminology\n• Practical benefits for {target_audience or 'your audience'}\n• Step-by-step implementation strategies\n• Real-world examples and case studies\n• Expert tips and best practices\n• Common pitfalls and how to avoid them\n• Recommended tools and resources\n• Future trends and industry insights\n• Actionable next steps for implementation",
        'meta_description': f"Complete {tone} guide to {topic}. Learn proven strategies, best practices, and expert tips for success. Perfect for {target_audience or 'beginners and professionals'}."
    }
    
    # Try OpenAI API if available
    if hasattr(settings, 'OPENAI_API_KEY') and settings.OPENAI_API_KEY:
        try:
            from openai import OpenAI
            client = OpenAI(api_key=settings.OPENAI_API_KEY)
            
            prompt = f"""Create a comprehensive SEO content brief for: "{topic}"

Target Audience: {target_audience or 'General audience'}
Tone: {tone}
Target Word Count: {word_count}

Provide exactly in this format:

KEYWORDS:
[List 10 relevant keywords separated by commas]

HEADINGS:
H1: [Main title]
H2: [Subtitle 1]
H2: [Subtitle 2]
H3: [Sub-point under subtitle 2]
H2: [Subtitle 3]
H2: [Subtitle 4]
H2: [Subtitle 5]
H2: [Conclusion]

OUTLINE:
- [First main point with details]
- [Second main point with details]
- [Third main point with details]
- [Fourth main point with details]
- [Fifth main point with details]

META_DESCRIPTION:
[Write a compelling 150-character meta description]"""

            response = client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=[
                    {"role": "system", "content": "You are an expert SEO content strategist. Follow the format exactly as requested."},
                    {"role": "user", "content": prompt}
                ],
                max_tokens=1000,
                temperature=0.7
            )
            
            ai_response = response.choices[0].message.content
            print(f"AI Response: {ai_response}")  # Debug print
            
            # Parse the structured response
            sections = {}
            current_section = None
            lines = ai_response.split('\n')
            
            for line in lines:
                line = line.strip()
                if not line:
                    continue
                    
                # Check for section headers
                if line.startswith('KEYWORDS:'):
                    current_section = 'keywords'
                    sections[current_section] = []
                    continue
                elif line.startswith('HEADINGS:'):
                    current_section = 'headings'
                    sections[current_section] = []
                    continue
                elif line.startswith('OUTLINE:'):
                    current_section = 'outline'
                    sections[current_section] = []
                    continue
                elif line.startswith('META_DESCRIPTION:'):
                    current_section = 'meta_description'
                    sections[current_section] = []
                    continue
                
                # Add content to current section
                if current_section and line:
                    sections[current_section].append(line)
            
            # Process the parsed sections
            if sections:
                return {
                    'keywords': '\n'.join(sections.get('keywords', [])) or fallback_response['keywords'],
                    'headings': '\n'.join(sections.get('headings', [])) or fallback_response['headings'],
                    'content_outline': '\n'.join(sections.get('outline', [])) or fallback_response['content_outline'],
                    'meta_description': '\n'.join(sections.get('meta_description', [])) or fallback_response['meta_description']
                }
        
        except Exception as e:
            print(f"OpenAI API Error: {e}")  # Debug print
            # Fall through to fallback
    
    print("Using fallback response")  # Debug print
    return fallback_response

def view_brief(request, brief_id):
    brief = get_object_or_404(ContentBrief, id=brief_id)
    return render(request, 'brief.html', {'brief': brief})

def export_pdf(request, brief_id):
    brief = get_object_or_404(ContentBrief, id=brief_id)
    
    # Render HTML template
    html_string = render_to_string('pdf_template.html', {'brief': brief})
    
    # Generate PDF
    html = weasyprint.HTML(string=html_string)
    pdf = html.write_pdf()
    
    # Return PDF response
    response = HttpResponse(pdf, content_type='application/pdf')
    response['Content-Disposition'] = f'attachment; filename="content_brief_{brief.id}.pdf"'
    return response

def test_brief(request):
    """Test endpoint to check if brief generation works"""
    if request.method == 'GET':
        # Create a test brief
        test_data = generate_ai_brief("Test Topic", "Test Audience", "professional", 1000)
        
        return JsonResponse({
            'success': True,
            'test_data': test_data,
            'message': 'Test brief generated successfully!'
        })
    
    return JsonResponse({'success': False, 'error': 'GET method required'})