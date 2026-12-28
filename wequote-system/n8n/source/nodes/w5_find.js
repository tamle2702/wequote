// W5: pick the oldest RFQ marked "Quote received" that has no E_Levelling row yet (one per run)
const cfg = $('Config').first().json;
const t = parseTables($('Read sheet').first().json);
requireCols(t, 'D_RFQ_Log', ['RFQ ID','Package ID','Sub ID','Status','Response date','Quote ex-GST','Quote file / email link','Gmail thread ID','Automation log']);
requireCols(t, 'E_Levelling', ['Package ID','Sub ID','Quote ref / date','Quoted ex-GST','Validity (days)','Programme / lead time','Exclusions / qualifications','Benchmark consent (Y/N)','Notes']);
requireCols(t, 'E_Rates', ['Package ID','Sub ID','Trade','Job type','Building type','Region','Quote date','Line no.','Zone','Item','Finish codes','Unit','Qty','Rate ex-GST','Amount ex-GST','Benchmark consent','Imported']);
const key = r => str(r['Package ID']) + '|' + str(r['Sub ID']);
const inE = new Set(t.E_Levelling.rows.filter(r => str(r['Package ID'])).map(key));
const todo = t.D_RFQ_Log.rows.filter(r => str(r['RFQ ID']) && str(r['Status']) === 'Quote received' && str(r['Gmail thread ID'])
  && !inE.has(key(r)) && !/^W5 (done|skipped)/.test(str(r['Automation log'])));
if (!todo.length) return [];
todo.sort((a, b) => (Number(a['Response date']) || 99999) - (Number(b['Response date']) || 99999));
const r = todo[0];
const ctx = rfqContext(t, r);
const folderLink = ctx.job ? str(ctx.job['Docs folder link']) : '';
const folderId = (folderLink.match(/\/folders\/([\w-]+)/) || [])[1] || '';
const firstEmpty = (tab, k) => { const x = t[tab].rows.find(x => !str(x[k])); return x ? x._row : HDR_ROW + t[tab].rows.length + 1; };
const D = h => cell(t, 'D_RFQ_Log', h, r._row, '').range;
const E = h => colLetter(t.E_Levelling.col[h]);
const Rc = h => colLetter(t.E_Rates.col[h]);
return [{ json: {
  rfqId: str(r['RFQ ID']), packageId: str(r['Package ID']), subId: str(r['Sub ID']), threadId: str(r['Gmail thread ID']),
  company: ctx.sub ? str(ctx.sub['Company name']) : str(r['Sub ID']), subEmail: ctx.sub ? str(ctx.sub['Email']) : '',
  trade: ctx.pkg ? str(ctx.pkg['Trade']) : '', project: ctx.job ? str(ctx.job['Project name']).replace(/^SAMPLE - /, '') : '',
  jobNo: ctx.jobNo, folderId, others: todo.length - 1,
  ranges: { price: D('Quote ex-GST'), link: D('Quote file / email link'), log: D('Automation log') },
  eRow: firstEmpty('E_Levelling', 'Package ID'),
  eCols: { pkg: E('Package ID'), sub: E('Sub ID'), ref: E('Quote ref / date'), price: E('Quoted ex-GST'), valid: E('Validity (days)'), prog: E('Programme / lead time'),
    excl: E('Exclusions / qualifications'), consent: E('Benchmark consent (Y/N)'), notes: E('Notes') },
  rRow: firstEmpty('E_Rates', 'Package ID'),
  rFirst: Rc('Package ID'), rLast: Rc('Imported'),
} }];
