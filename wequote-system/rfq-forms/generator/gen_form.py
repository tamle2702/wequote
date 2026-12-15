import sys, openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.workbook.protection import WorkbookProtection
import json
spec=json.load(open(sys.argv[1])); out=sys.argv[2]
wb=openpyxl.Workbook(); ws=wb.active; ws.title='Quote'
NAVY='1F3A5F'; A='Arial'
f=lambda **k: Font(name=A, **k)
YEL=PatternFill('solid',fgColor='FFF2CC'); GREY=PatternFill('solid',fgColor='EEF2F7'); HDR=PatternFill('solid',fgColor=NAVY)
thin=Side(style='thin',color='BFBFBF'); B=Border(left=thin,right=thin,top=thin,bottom=thin)
widths={'A':5,'B':34,'C':40,'D':13,'E':12,'F':11,'G':8,'H':16,'I':15,'J':34}
for k,v in widths.items(): ws.column_dimensions[k].width=v
ws.sheet_view.showGridLines=False
inputs=[]
def cell(ref,val=None,font=None,fill=None,fmt=None,border=False,wrap=False,inp=False):
    c=ws[ref]
    if val is not None: c.value=val
    c.font=font or f(size=10)
    if fill: c.fill=fill
    if fmt: c.number_format=fmt
    if border: c.border=B
    c.alignment=Alignment(wrap_text=wrap,vertical='top')
    if inp: c.fill=YEL; c.border=B; c.protection=openpyxl.styles.Protection(locked=False); inputs.append(ref)
    return c
cell('A1',spec['title'],f(size=16,bold=True,color=NAVY))
cell('A2','TEST / SAMPLE - past job, no work will be awarded.',f(size=10,bold=True,color='C00000'))
cell('A3','Fill in the yellow cells only. All prices in AUD, excluding GST. Totals calculate automatically.',f(size=10,color='555555'))
def section(row,title):
    for col in 'ABCDEFGHIJ': ws[f'{col}{row}'].fill=HDR
    cell(f'A{row}',title,f(size=11,bold=True,color='FFFFFF'),HDR)
section(5,'1. Project (filled in by WeQuote)')
proj=[tuple(x) for x in spec['project']]
r=6
for k,v in proj:
    cell(f'B{r}',k,f(size=10,bold=True)); ws.merge_cells(f'C{r}:J{r}'); cell(f'C{r}',v,fill=GREY); r+=1
r+=1; section(r,'2. Your details'); r+=1
det_start=r
for k,fmt in [('Company name',None),('ABN',None),('Contact name',None),('Phone',None),('Email',None),('Date of quote','dd/mm/yyyy')]:
    cell(f'B{r}',k,f(size=10,bold=True)); ws.merge_cells(f'C{r}:E{r}'); cell(f'C{r}',inp=True,fmt=fmt)
    for col in 'DE': ws[f'{col}{r}'].fill=YEL; ws[f'{col}{r}'].border=B; ws[f'{col}{r}'].protection=openpyxl.styles.Protection(locked=False)
    r+=1
DET={'company':det_start,'date':det_start+5}
r+=1; section(r,'3. Pricing - enter your quantity and rate; use "item" lines for lump sums'); r+=1
hdr=['No.','Zone','Item','Finish codes','Zone floor area (m2) - for reference','Your qty','Unit','Rate $ ex-GST','Amount $ ex-GST','Notes / assumptions']
for i,h in enumerate(hdr):
    c=ws.cell(r,i+1,h); c.font=f(size=10,bold=True,color='FFFFFF'); c.fill=PatternFill('solid',fgColor='5B7290'); c.alignment=Alignment(wrap_text=True,vertical='center'); c.border=B
ws.row_dimensions[r].height=42
lines=[tuple(x) for x in spec['lines']]
first=r+1
for n,(z,it,codes,area,qty,unit) in enumerate(lines,1):
    r+=1
    cell(f'A{r}',n,border=True); cell(f'B{r}',z,border=True,wrap=True)
    if z.startswith('Other'):
        cell(f'C{r}',inp=True); cell(f'D{r}',inp=True); cell(f'G{r}',inp=True)
    else:
        cell(f'C{r}',it,border=True,wrap=True); cell(f'D{r}',codes,border=True); cell(f'G{r}',unit,border=True)
    cell(f'E{r}',area,border=True,fmt='#,##0',fill=GREY)
    cell(f'F{r}',qty,inp=True,fmt='#,##0.##')
    cell(f'H{r}',inp=True,fmt='$#,##0.00')
    cell(f'I{r}',f'=IF(AND(ISNUMBER(F{r}),ISNUMBER(H{r})),F{r}*H{r},"")',border=True,fmt='$#,##0.00',fill=GREY)
    cell(f'J{r}',inp=True,wrap=True)
last=r
r+=1; cell(f'H{r}','Subtotal ex-GST',f(size=10,bold=True)); cell(f'I{r}',f'=SUM(I{first}:I{last})',f(size=10,bold=True),GREY,'$#,##0.00',True); sub=r
r+=1; cell(f'H{r}','GST 10%',f(size=10)); cell(f'G{r}',0.1,fmt='0%',font=f(size=8,color='808080')); cell(f'I{r}',f'=ROUND(I{sub}*G{r},2)',fill=GREY,fmt='$#,##0.00',border=True); gst=r
r+=1; cell(f'H{r}','Total inc GST',f(size=10,bold=True)); cell(f'I{r}',f'=I{sub}+I{gst}',f(size=10,bold=True),GREY,'$#,##0.00',True)
r+=2; section(r,'4. Terms, inclusions and compliance'); r+=1
yn=DataValidation(type='list',formula1='"Yes,No"',allow_blank=True); ws.add_data_validation(yn)
terms=[('Quote valid for (days)','0',None),('Earliest start after award (days)','0',None),('Duration on site (working days)','0',None),('Crew size','0',None),
('After-hours work included?',None,'yn'),*[(q,None,'yn') for q in spec['yn_questions']],
('Public liability cover ($m)','0',None),('Public liability expiry','dd/mm/yyyy',None),('WorkSafe Victoria registered?',None,'yn'),('SWMS available?',None,'yn'),
('Exclusions and assumptions',None,None),('OK for WeQuote to use your rates anonymously for pricing benchmarks?',None,'yn')]
TERMS={}
for k,fmt,v in terms:
    cell(f'B{r}',k,f(size=10,bold=True),wrap=True); ws.merge_cells(f'C{r}:E{r}') if k!='Exclusions and assumptions' else ws.merge_cells(f'C{r}:J{r}')
    cell(f'C{r}',inp=True,fmt=fmt,wrap=True)
    for col in ('DE' if k!='Exclusions and assumptions' else 'DEFGHIJ'):
        ws[f'{col}{r}'].fill=YEL; ws[f'{col}{r}'].border=B; ws[f'{col}{r}'].protection=openpyxl.styles.Protection(locked=False)
    if v: yn.add(f'C{r}')
    if len(k)>30 and not k.startswith(('OK','Excl')): ws.row_dimensions[r].height=28
    if k.startswith('Exclusions'): ws.row_dimensions[r].height=60
    if k.startswith('OK for'): ws.row_dimensions[r].height=42
    TERMS[k]=r; r+=1
r+=1
cell(f'B{r}','Return this file by email to WeQuote. Questions: reply to the RFQ email.',f(size=9,italic=True,color='555555'))
dv=DataValidation(type='decimal',operator='greaterThanOrEqual',formula1='0',allow_blank=True); ws.add_data_validation(dv); dv.add(f'F{first}:F{last}'); dv.add(f'H{first}:H{last}')
ws.freeze_panes='A5'
ws.page_setup.orientation='landscape'; ws.page_setup.fitToWidth=1; ws.page_setup.fitToHeight=0; ws.sheet_properties.pageSetUpPr.fitToPage=True
ws.protection.sheet=True; ws.protection.formatColumns=False; ws.protection.formatRows=False
# Data sheet: flat rows for import / benchmarking
d=wb.create_sheet('Data')
cols=['Quote ref','Trade','Job type','Building type','Region','Quote date','Company','Line no.','Zone','Item','Finish codes','Unit','Qty','Rate ex-GST','Amount ex-GST','Benchmark OK']
for i,h in enumerate(cols):
    c=d.cell(1,i+1,h); c.font=f(size=10,bold=True,color='FFFFFF'); c.fill=HDR
    d.column_dimensions[openpyxl.utils.get_column_letter(i+1)].width=16
for k,line in enumerate(range(first,last+1)):
    rr=k+2
    vals=['=Quote!$C$6','=Quote!$C$9','=Quote!$C$10','=Quote!$C$11','=Quote!$C$12',f'=IF(Quote!$C${DET["date"]}="","",Quote!$C${DET["date"]})',f'=IF(Quote!$C${DET["company"]}="","",Quote!$C${DET["company"]})',
          f'=Quote!A{line}',f'=Quote!B{line}',f'=IF(Quote!C{line}="","",Quote!C{line})',f'=IF(Quote!D{line}="","",Quote!D{line})',f'=IF(Quote!G{line}="","",Quote!G{line})',
          f'=IF(Quote!F{line}="","",Quote!F{line})',f'=IF(Quote!H{line}="","",Quote!H{line})',f'=Quote!I{line}',f'=IF(Quote!$C${TERMS[[t for t in TERMS if t.startswith("OK for")][0]]}="","",Quote!$C${TERMS[[t for t in TERMS if t.startswith("OK for")][0]]})']
    for i,v in enumerate(vals):
        c=d.cell(rr,i+1,v); c.font=f(size=10)
        if i==5: c.number_format='dd/mm/yyyy'
        if i in (13,14): c.number_format='$#,##0.00'
d.cell(len(range(first,last+1))+3,1,'For WeQuote use: one row per priced line, read automatically into the quote log. Do not edit.').font=f(size=9,italic=True,color='555555')
d.protection.sheet=True
wb.save(out); print(first,last,DET,TERMS)
