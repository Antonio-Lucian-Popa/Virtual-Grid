# Exemplu Django

Un singur fișier (`app.py`), fără bază de date: datele stau în `comenzi.json`.

```bash
cd ../.. && npm run build          # o dată: creează dist/ (sau folosește dist/ din repository)
cd examples/django
python -m venv .venv && . .venv/bin/activate && pip install django
python app.py runserver            # http://127.0.0.1:8000/
```

Ce arată:

- `{{ config|json_script:"comenzi-config" }}` + `<div data-virtual-grid data-config="comenzi-config">`: grid fără cod de inițializare;
- **Salvează (formular)**: POST clasic, cu `{% csrf_token %}`; datele vin în `request.POST['grid_data']` (JSON);
- **Salvează fără reîncărcare**: `vg.saveChanges(grid, '/salveaza/')`, care trimite doar modificările (JSON + header `X-CSRFToken`);
- `UnsavedChangesGuard`: întreabă la refresh și recuperează ciorna.

Validarea rămâne pe server (`curata()`): nu te baza pe ce trimite browserul.

## Asistentul AI (opțional)

```bash
pip install anthropic
export ANTHROPIC_API_KEY=...       # cheia ta, doar în mediul serverului
python app.py runserver
```

Cu pachetul `anthropic` instalat, pagina primește panoul AI (Ctrl+K în tabel), iar `app.py` adaugă ruta `/ai/` din `ai_view.py`. View-ul:

- citește promptul de sistem și schema din `dist/ai-protocol.json` (browserul nu le poate schimba);
- limitează mărimea cererii și a contextului;
- cere modelului un răspuns după schemă (structured outputs) și activează reluarea automată pe un model de rezervă dacă cererea e refuzată (`fallbacks='default'`);
- întoarce `{ message, actions }` sau `{ error }` cu un mesaj clar (fără cheie, prea multe cereri, serviciu indisponibil).

Într-un proiect real mai pui `@login_required` și o limită de cereri pe utilizator: fiecare cerere costă.
