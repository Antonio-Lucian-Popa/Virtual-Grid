"""
Asistentul AI pentru virtual-grid, pe server (Django). Cheia API stă AICI, nu în browser.

    pip install django anthropic
    export ANTHROPIC_API_KEY=...        # cheia ta, doar în mediul serverului

Browserul (AiAssistant) trimite { version, request, language, table }. View-ul adaugă promptul de
sistem și schema din dist/ai-protocol.json (aceleași texte ca în librărie), cere modelului un
răspuns care respectă schema (structured outputs) și întoarce { message, actions }.
Librăria verifică din nou acțiunile și le arată utilizatorului înainte de a le aplica.

Într-un proiect real mai adaugi: @login_required, o limită de cereri pe utilizator (de ex.
django-ratelimit) și, dacă vrei, jurnalizarea cererilor.
"""
import json
import os
from pathlib import Path

import anthropic
from django.http import JsonResponse
from django.views.decorators.http import require_POST

PROTOCOL = json.loads((Path(__file__).resolve().parent.parent.parent / 'dist' / 'ai-protocol.json').read_text('utf-8'))
MODEL = 'claude-opus-5-5'
MAX_REQUEST_CHARS = 2000
MAX_TABLE_BYTES = 60_000  # numele coloanelor + câteva valori de exemplu; nu primim tabele întregi

_client = None


def _anthropic():
    """Clientul se creează o dată; citește ANTHROPIC_API_KEY din mediul serverului."""
    global _client
    if _client is None:
        _client = anthropic.Anthropic()
    return _client


def _error(message, status):
    return JsonResponse({'error': message}, status=status)


@require_POST
def ai_command(request):
    try:
        payload = json.loads(request.body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return _error('Cerere invalidă.', 400)
    if not isinstance(payload, dict) or payload.get('version') != PROTOCOL['version']:
        return _error('Versiunea librăriei nu se potrivește cu serverul; actualizează dist/ai-protocol.json.', 400)

    text = str(payload.get('request') or '').strip()[:MAX_REQUEST_CHARS]
    table = payload.get('table')
    if not text or not isinstance(table, dict):
        return _error('Lipsește cererea sau descrierea tabelului.', 400)
    if not os.environ.get('ANTHROPIC_API_KEY'):
        return _error('Serverul nu are o cheie API (ANTHROPIC_API_KEY).', 503)
    if len(json.dumps(table, ensure_ascii=False).encode('utf-8')) > MAX_TABLE_BYTES:
        return _error('Contextul trimis e prea mare.', 413)
    language = payload.get('language') if payload.get('language') in ('ro', 'en') else 'ro'

    # Doar datele utilizatorului merg în mesajul „user”; promptul de sistem e al serverului.
    user_content = json.dumps({'request': text, 'language': language, 'table': table}, ensure_ascii=False)

    try:
        response = _anthropic().beta.messages.create(
            model=MODEL,
            max_tokens=16000,
            # Dacă modelul refuză o cerere, API-ul o reia singur pe un model de rezervă potrivit.
            betas=['server-side-fallback-2026-07-01'],
            fallbacks='default',
            system=[{'type': 'text', 'text': PROTOCOL['system'], 'cache_control': {'type': 'ephemeral'}}],
            # effort „low”: cereri scurte, utilizatorul așteaptă în pagină. Crește-l dacă vrei
            # răspunsuri mai atente la cereri complicate.
            output_config={
                'effort': 'low',
                'format': {'type': 'json_schema', 'schema': PROTOCOL['schema']},
            },
            messages=[{'role': 'user', 'content': user_content}],
        )
    except anthropic.AuthenticationError:
        return _error('Serverul nu are o cheie API validă (ANTHROPIC_API_KEY).', 500)
    except anthropic.RateLimitError:
        return _error('Prea multe cereri spre AI acum. Încearcă din nou peste puțin timp.', 429)
    except anthropic.APIStatusError as err:
        return _error(f'Serviciul AI a răspuns cu o eroare ({err.status_code}).', 502)
    except anthropic.APIConnectionError:
        return _error('Serviciul AI nu poate fi contactat.', 502)
    except anthropic.AnthropicError:
        return _error('Cererea către serviciul AI a eșuat.', 502)

    if response.stop_reason == 'refusal':
        msg = 'Nu pot ajuta cu această cerere.' if language == 'ro' else 'I can’t help with this request.'
        return JsonResponse({'message': msg, 'actions': []})
    if response.stop_reason == 'max_tokens':
        return _error('Răspunsul AI a fost incomplet. Reformulează cererea mai scurt.', 502)

    text_block = next((block.text for block in response.content if block.type == 'text'), None)
    try:
        plan = json.loads(text_block or '')
    except json.JSONDecodeError:
        return _error('Răspunsul AI nu a putut fi citit.', 502)
    return JsonResponse({'message': plan.get('message', ''), 'actions': plan.get('actions', [])})
