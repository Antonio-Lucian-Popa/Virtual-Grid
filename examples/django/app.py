"""
Exemplu Django minim pentru virtual-grid, într-un singur fișier (fără bază de date: datele stau
în comenzi.json, ca să se vadă clar ce primește și ce salvează serverul).

    pip install django
    python app.py runserver          # apoi http://127.0.0.1:8000/

Într-un proiect real:
  - copiezi dist/virtual-grid.min.js și dist/virtual-grid.min.css în static/ (sau le iei de pe CDN);
  - view-ul trimite datele cu json_script, iar salvarea vine fie din formular (grid_data),
    fie prin fetch, ca JSON (vg.saveChanges), cu token-ul CSRF;
  - în loc de comenzi.json folosești modelele tale (vezi salveaza_modificari).
"""
import json
import sys
from pathlib import Path

from django.conf import settings

BASE = Path(__file__).resolve().parent
DIST = BASE.parent.parent / 'dist'  # build-ul librăriei (npm run build)
DATA_FILE = BASE / 'comenzi.json'

settings.configure(
    DEBUG=True,
    SECRET_KEY='doar-pentru-exemplu-schimba-in-productie',
    ALLOWED_HOSTS=['127.0.0.1', 'localhost'],
    ROOT_URLCONF=__name__,
    MIDDLEWARE=[
        'django.middleware.security.SecurityMiddleware',
        'django.middleware.common.CommonMiddleware',
        'django.middleware.csrf.CsrfViewMiddleware',
    ],
    INSTALLED_APPS=['django.contrib.staticfiles'],
    TEMPLATES=[{'BACKEND': 'django.template.backends.django.DjangoTemplates', 'DIRS': [BASE / 'templates']}],
    STATIC_URL='/static/',
    STATICFILES_DIRS=[('virtual-grid', DIST)],  # → {% static 'virtual-grid/virtual-grid.min.js' %}
)

from django.http import HttpResponseBadRequest, JsonResponse  # noqa: E402
from django.shortcuts import redirect, render  # noqa: E402
from django.urls import path  # noqa: E402
from django.views.decorators.http import require_POST  # noqa: E402

COLUMNS = [
    {'title': 'Produs', 'data': 'produs', 'width': 180},
    {'title': 'Cantitate', 'data': 'cantitate', 'type': 'numeric', 'width': 100},
    {'title': 'Preț', 'data': 'pret', 'type': 'numeric', 'width': 100},
    {'title': 'Livrare', 'data': 'livrare', 'type': 'date', 'width': 130},
    {'title': 'Status', 'data': 'status', 'type': 'dropdown', 'source': ['Nou', 'În lucru', 'Livrat'], 'width': 110},
]
START = [
    {'produs': 'Laptop stand', 'cantitate': 10, 'pret': 54, 'livrare': '2026-12-10', 'status': 'Nou'},
    {'produs': 'Monitor 27"', 'cantitate': 4, 'pret': 1299, 'livrare': '2026-12-12', 'status': 'În lucru'},
    {'produs': 'Tastatură', 'cantitate': 25, 'pret': 189, 'livrare': '', 'status': 'Nou'},
]
FIELDS = {c['data'] for c in COLUMNS}


def citeste():
    return json.loads(DATA_FILE.read_text('utf-8')) if DATA_FILE.exists() else [dict(r) for r in START]


def scrie(rows):
    DATA_FILE.write_text(json.dumps(rows, ensure_ascii=False, indent=2), 'utf-8')


def curata(row):
    """Validarea rămâne pe server: doar câmpurile cunoscute, tipurile corecte."""
    out = {f: row.get(f, '') for f in FIELDS}
    for f in ('cantitate', 'pret'):
        if out[f] in ('', None):
            out[f] = ''
        elif not isinstance(out[f], (int, float)):
            raise ValueError(f'{f}: „{out[f]}” nu e număr')
    return out


def pagina(request):
    """Pagina cu grid-ul; datele intră în template prin json_script (sigur la XSS)."""
    return render(request, 'comenzi.html', {
        'config': {'columns': COLUMNS, 'data': citeste(), 'locale': 'ro-RO'},
        'salvat': request.GET.get('salvat'),
        'ai': ai_command is not None,
    })


@require_POST
def trimite_formular(request):
    """Varianta 1: formular clasic. Grid-ul pune toate rândurile în câmpul ascuns grid_data."""
    try:
        rows = [curata(r) for r in json.loads(request.POST['grid_data'])]
    except (KeyError, ValueError, TypeError) as err:
        return HttpResponseBadRequest(f'Date invalide: {err}')
    scrie(rows)
    return redirect('/?salvat=formular')


@require_POST
def salveaza_modificari(request):
    """
    Varianta 2: fetch cu JSON (vg.saveChanges), doar modificările:
      {"changes": {"updated": [{row, column, value}], "inserted": [{id, position, values}], "removed": [row]}}
    `row` e indexul rândului în datele trimise la încărcare. Cu modele Django ai pune în date și
    id-ul înregistrării (o coloană readOnly sau ascunsă) și ai face Model.objects.filter(pk=…).update(…).
    """
    try:
        changes = json.loads(request.body)['changes']
        rows = citeste()
        for ch in changes['updated']:
            if ch['column'] not in FIELDS:
                raise ValueError(f'coloană necunoscută {ch["column"]}')
            rows[ch['row']][ch['column']] = ch['value']
        rows = [curata(r) for r in rows]
        removed = set(changes['removed'])
        kept = [r for i, r in enumerate(rows) if i not in removed]
        for ins in sorted(changes['inserted'], key=lambda x: x['position']):
            kept.insert(min(ins['position'], len(kept)), curata(ins['values']))
    except (KeyError, IndexError, ValueError, TypeError, json.JSONDecodeError) as err:
        return JsonResponse({'ok': False, 'error': str(err)}, status=400)
    scrie(kept)
    return JsonResponse({'ok': True, 'rows': len(kept), 'data': kept})


urlpatterns = [
    path('', pagina),
    path('trimite/', trimite_formular),
    path('salveaza/', salveaza_modificari),
]

# Asistentul AI (opțional): pip install anthropic și ANTHROPIC_API_KEY în mediul serverului.
try:
    from ai_view import ai_command  # noqa: E402
except ImportError:
    ai_command = None
if ai_command:
    urlpatterns.append(path('ai/', ai_command))

if __name__ == '__main__':
    from django.core.management import execute_from_command_line
    execute_from_command_line(sys.argv)
