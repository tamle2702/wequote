import openpyxl, json, datetime, sys
wb=openpyxl.load_workbook(sys.argv[1],data_only=True)
TABS=['Summary','A_Builders','B_Subcontractors','Contacts','C_Jobs','C_Packages','C_Docs','D_RFQ_Log','D_Calls','E_Levelling','E_Summary','F_Invoices','F_Expenses','F_TimeLog','F_Monthly','Automation','Lists']
def cv(v):
    if v is None: return ''
    if isinstance(v,(datetime.datetime,datetime.date)): return v.strftime('%Y-%m-%d')
    if isinstance(v,float) and v.is_integer(): return int(v)
    return v
out={}
for t in TABS:
    ws=wb[t]
    rows=[[cv(c) for c in r] for r in ws.iter_rows(min_row=3 if t not in('Summary',) else 1,values_only=True)]
    # header = first row; drop rows that are fully empty
    hi=next(i for i,r in enumerate(rows) if sum(1 for x in r if x!='')>=4) if t!='Summary' else 0
    print(t,'header row',hi+3,file=sys.stderr)
    rows=rows[hi:]; hdr=rows[0]; body=[r for r in rows[1:] if any(x!='' for x in r)]
    # trim columns: keep up to last non-empty header (or data)
    n=max([i+1 for i,x in enumerate(hdr) if x!='']+[0])
    if t=='Summary': n=max(max([i+1 for i,x in enumerate(r) if x!=''] or [0]) for r in rows)
    out[t]=[r[:n] for r in [hdr]+body] if t!='Summary' else [r[:n] for r in rows if any(x!='' for x in r)]
    print(t,len(out[t])-1,'rows',n,'cols', file=sys.stderr)
json.dump(out,open(sys.argv[2],'w'),ensure_ascii=False,separators=(',',':'))
