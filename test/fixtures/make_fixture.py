# Generează test/fixtures/handmade.xlsx: un .xlsx scris de mână, comprimat deflate, cu tot ce
# readXLSX trebuie să înțeleagă și ce LibreOffice nu produce singur. Rulare (din rădăcina proiectului):
#   python3 -I test/fixtures/make_fixture.py
#
# Conține: sharedStrings cu runde rich-text și fonetic <rPh>, entități și CDATA; formule „shared”
# (master + copii) și o formulă matrice; formate de dată personalizate (plus [h]:mm și text citat,
# care NU sunt date); workbookPr date1904="1"; inlineStr; t="d"; t="e"; prefixe de namespace (x:);
# relații cu ținte absolute (/xl/...); un chartsheet de sărit; panouri înghețate; rânduri și
# coloane ascunse; uniri; rânduri/celule fără atributul r. ZIP-ul e scris într-un flux fără seek,
# deci fiecare intrare are bitul 3 („data descriptor”) și dimensiuni 0 în antetul local.

import io
import os
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'handmade.xlsx')

MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
PKG = 'http://schemas.openxmlformats.org/package/2006/relationships'
HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'

content_types = HEAD + (
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
    '<Default Extension="xml" ContentType="application/xml"/>'
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
    '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
    '<Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
    '<Override PartName="/xl/chartsheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.chartsheet+xml"/>'
    '<Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/>'
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
    '</Types>'
)

# ținta absolută „/xl/workbook.xml”
root_rels = HEAD + (
    f'<Relationships xmlns="{PKG}">'
    f'<Relationship Id="rId1" Type="{REL}/officeDocument" Target="/xl/workbook.xml"/>'
    '</Relationships>'
)

# prefix x: pe namespace-ul principal; ordinea foilor: Date, Grafic (chartsheet), Foaie 2
workbook = HEAD + (
    f'<x:workbook xmlns:x="{MAIN}" xmlns:r="{REL}">'
    '<x:workbookPr date1904="1"/>'
    '<x:sheets>'
    '<x:sheet name="Date &amp; calcule" sheetId="1" r:id="rId1"/>'
    '<x:sheet name="Grafic" sheetId="2" r:id="rId2"/>'
    '<x:sheet name="Foaie 2" sheetId="3" r:id="rId3"/>'
    '</x:sheets>'
    '<x:definedNames><x:definedName name="Total">\'Date &amp; calcule\'!$B$2:$B$6</x:definedName></x:definedNames>'
    '</x:workbook>'
)

workbook_rels = HEAD + (
    f'<Relationships xmlns="{PKG}">'
    f'<Relationship Id="rId1" Type="{REL}/worksheet" Target="/xl/worksheets/sheet1.xml"/>'
    f'<Relationship Id="rId2" Type="{REL}/chartsheet" Target="chartsheets/sheet1.xml"/>'
    f'<Relationship Id="rId3" Type="{REL}/worksheet" Target="./worksheets/../worksheets/sheet2.xml"/>'
    f'<Relationship Id="rId4" Type="{REL}/sharedStrings" Target="sharedStrings.xml"/>'
    f'<Relationship Id="rId5" Type="{REL}/styles" Target="/xl/styles.xml"/>'
    f'<Relationship Id="rId6" Type="{REL}/hyperlink" Target="https://example.com/" TargetMode="External"/>'
    '</Relationships>'
)

# 0 Nume, 1 Valoare, 2 Dublu, 3 rich-text, 4 cu fonetic, 5 entități, 6 CDATA, 7 gol
shared_strings = HEAD + (
    f'<sst xmlns="{MAIN}" count="8" uniqueCount="8">'
    '<si><t>Nume</t></si>'
    '<si><t>Valoare</t></si>'
    '<si><t>Dublu</t></si>'
    '<si><r><t xml:space="preserve">Text </t></r><r><rPr><b/></rPr><t>îngroșat</t></r>'
    '<r><rPr><i/></rPr><t xml:space="preserve"> și cursiv</t></r></si>'
    '<si><t>東京</t><rPh sb="0" eb="2"><t>トウキョウ</t></rPh><phoneticPr fontId="1"/></si>'
    '<si><t>A &amp; B &lt;c&gt; &quot;d&quot; &apos;e&apos; &#537;&#x21B;</t></si>'
    '<si><t><![CDATA[<brut> & neprocesat]]></t></si>'
    '<si><t/></si>'
    '</sst>'
)

# cellXfs: 0 general, 1 dd/mm/yyyy (personalizat), 2 [h]:mm (durată), 3 "Day "0 (text citat),
# 4 id 22 (dată + oră încorporat), 5 id 14 (dată încorporată), 6 m/d/yy\ h:mm cu escape
styles = HEAD + (
    f'<styleSheet xmlns="{MAIN}">'
    '<numFmts count="4">'
    '<numFmt numFmtId="164" formatCode="dd/mm/yyyy;@"/>'
    '<numFmt numFmtId="165" formatCode="[h]:mm"/>'
    '<numFmt numFmtId="166" formatCode="&quot;Day &quot;0.00"/>'
    '<numFmt numFmtId="167" formatCode="[$-418]yyyy\\-mm\\-dd\\ hh:mm"/>'
    '</numFmts>'
    '<fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts>'
    '<fills count="1"><fill><patternFill patternType="none"/></fill></fills>'
    '<borders count="1"><border/></borders>'
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
    '<cellXfs count="7">'
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'
    '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>'
    '<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>'
    '<xf numFmtId="166" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>'
    '<xf numFmtId="22" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>'
    '<xf numFmtId="14" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>'
    '<xf numFmtId="167" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>'
    '</cellXfs>'
    '</styleSheet>'
)

# Foaia 1 (A1:H7). Coloana C: formulă shared si=0 (C2 master, C3:C6 copii);
# D2:E3: shared si=1 cu șir literal, referință absolută și referințe calificate cu foaia;
# F2:F3 formulă matrice; G: date (1904); H: diverse tipuri.
sheet1 = HEAD + (
    f'<x:worksheet xmlns:x="{MAIN}" xmlns:r="{REL}">'
    '<x:dimension ref="A1:H7"/>'
    '<x:sheetViews><x:sheetView workbookViewId="0">'
    '<x:pane xSplit="1" ySplit="1" topLeftCell="B2" activePane="bottomRight" state="frozen"/>'
    '</x:sheetView></x:sheetViews>'
    '<x:cols>'
    '<x:col min="1" max="1" width="20.7109375" customWidth="1"/>'
    '<x:col min="2" max="3" width="10" customWidth="1"/>'
    '<x:col min="5" max="5" width="9.140625" hidden="1"/>'
    '<x:col min="9" max="16384" width="9.140625"/>'
    '</x:cols>'
    '<x:sheetData>'
    '<x:row r="1">'
    '<x:c r="A1" t="s"><x:v>0</x:v></x:c><x:c r="B1" t="s"><x:v>1</x:v></x:c><x:c r="C1" t="s"><x:v>2</x:v></x:c>'
    '</x:row>'
    '<x:row r="2">'
    '<x:c r="A2" t="s"><x:v>3</x:v></x:c><x:c r="B2"><x:v>10</x:v></x:c>'
    '<x:c r="C2"><x:f t="shared" ref="C2:C6" si="0">B2*2+$B$2-B$2+$B2</x:f><x:v>40</x:v></x:c>'
    '<x:c r="D2"><x:f t="shared" ref="D2:E3" si="1">_xlfn.CONCAT("B2",Sheet2!B2,\'Foaie 2\'!A1:B1,SUM(B:B),SUM(2:2))</x:f><x:v>x</x:v></x:c>'
    '<x:c r="E2"><x:f t="shared" si="1"/><x:v>y</x:v></x:c>'
    '<x:c r="F2"><x:f t="array" ref="F2:F3">SUM(B2:B3*2)</x:f><x:v>50</x:v></x:c>'
    '<x:c r="G2" s="1"><x:v>0</x:v></x:c>'
    '<x:c r="H2" t="inlineStr"><x:is><x:r><x:t>inline </x:t></x:r><x:r><x:rPr><x:b/></x:rPr><x:t>bogat</x:t></x:r></x:is></x:c>'
    '</x:row>'
    '<x:row r="3" hidden="1">'
    '<x:c r="A3" t="s"><x:v>4</x:v></x:c><x:c r="B3"><x:v>15</x:v></x:c>'
    '<x:c r="C3"><x:f t="shared" si="0"/><x:v>60</x:v></x:c>'
    '<x:c r="D3"><x:f t="shared" si="1"/></x:c>'
    '<x:c r="E3"><x:f t="shared" si="1"></x:f><x:v>z</x:v></x:c>'
    '<x:c r="F3"><x:v>0</x:v></x:c>'
    '<x:c r="G3" s="1"><x:v>43000</x:v></x:c>'
    '<x:c r="H3" t="d"><x:v>2024-05-06T00:00:00Z</x:v></x:c>'
    '</x:row>'
    '<x:row r="4">'
    '<x:c r="A4" t="s"><x:v>5</x:v></x:c><x:c r="B4"><x:v>-1.5</x:v></x:c>'
    '<x:c r="C4"><x:f t="shared" si="0"/><x:v>0</x:v></x:c>'
    '<x:c r="G4" s="4"><x:v>1.5</x:v></x:c>'
    '<x:c r="H4" t="d"><x:v>2024-05-06T13:45:30</x:v></x:c>'
    '</x:row>'
    '<x:row r="5">'
    '<x:c r="A5" t="s"><x:v>6</x:v></x:c><x:c r="B5"><x:v>1E3</x:v></x:c>'
    '<x:c r="C5"><x:f t="shared" si="0"/><x:v>0</x:v></x:c>'
    '<x:c r="G5" s="2"><x:v>1.25</x:v></x:c>'
    '<x:c r="H5" t="e"><x:v>#N/A</x:v></x:c>'
    '</x:row>'
    '<x:row r="6">'
    '<x:c r="A6" t="s"><x:v>7</x:v></x:c><x:c r="B6"><x:v>0</x:v></x:c>'
    '<x:c r="C6"><x:f t="shared" si="0"/></x:c>'
    '<x:c r="G6" s="3"><x:v>7</x:v></x:c>'
    '<x:c r="H6" t="b"><x:v>0</x:v></x:c>'
    '</x:row>'
    '<x:row r="7">'
    '<x:c r="A7" t="str"><x:f>_xlfn.TEXTJOIN(",",TRUE,"_xlfn.")</x:f><x:v>_xlfn.</x:v></x:c>'
    '<x:c r="G7" s="6"><x:v>45000.75</x:v></x:c>'
    '<x:c r="H7" s="5"/>'
    '</x:row>'
    '<x:row r="9" hidden="true"/>'
    '</x:sheetData>'
    '<x:mergeCells count="2"><x:mergeCell ref="A7:B7"/><x:mergeCell ref="D4:E6"/></x:mergeCells>'
    '</x:worksheet>'
)

# Foaia 2: rânduri și celule fără atributul r, o celulă stil gol, fără sheetViews
sheet2 = HEAD + (
    f'<worksheet xmlns="{MAIN}">'
    '<sheetData>'
    '<row><c t="b"><v>1</v></c><c><v>2</v></c></row>'
    '<row><c/><c><v>3</v></c><c s="0"/></row>'
    '</sheetData>'
    '</worksheet>'
)

chartsheet = HEAD + f'<chartsheet xmlns="{MAIN}"><sheetViews><sheetView workbookViewId="0"/></sheetViews></chartsheet>'


class Unseekable(io.RawIOBase):
    """Flux doar de scriere, fără seek: zipfile scrie atunci „data descriptor” (bitul 3)."""

    def __init__(self):
        self.buf = bytearray()

    def writable(self):
        return True

    def seekable(self):
        return False

    def write(self, b):
        self.buf += b
        return len(b)


out = Unseekable()
with zipfile.ZipFile(out, 'w', compression=zipfile.ZIP_DEFLATED) as z:
    parts = [
        ('[Content_Types].xml', content_types),
        ('_rels/.rels', root_rels),
        ('xl/', None),  # intrare de director, de ignorat
        ('xl/workbook.xml', workbook),
        ('xl/_rels/workbook.xml.rels', workbook_rels),
        ('xl/sharedStrings.xml', shared_strings),
        ('xl/styles.xml', styles),
        ('xl/worksheets/sheet1.xml', sheet1),
        ('xl/worksheets/sheet2.xml', sheet2),
        ('xl/chartsheets/sheet1.xml', chartsheet),
    ]
    for name, data in parts:
        info = zipfile.ZipInfo(name, date_time=(2026, 1, 1, 0, 0, 0))
        if data is None:
            z.writestr(info, b'')
            continue
        # [Content_Types].xml rămâne „stored”, ca să testăm ambele metode
        info.compress_type = zipfile.ZIP_STORED if name.startswith('[') else zipfile.ZIP_DEFLATED
        z.writestr(info, data.encode('utf-8'))
    z.comment = 'comentariu de arhivă: EOCD nu e la final fix'.encode('utf-8')

with open(OUT, 'wb') as f:
    f.write(bytes(out.buf))

print(f'scris {OUT} ({len(out.buf)} octeți)')
