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
