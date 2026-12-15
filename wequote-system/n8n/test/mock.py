"""Mock Google Sheets + Gmail + Anthropic API for testing the WeQuote n8n workflows offline."""
import json, base64, re, sys, datetime as dt
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import urlparse, parse_qs, unquote

LOG = []
def serial(d): return (dt.date.fromisoformat(d) - dt.date(1899, 12, 30)).days
TODAY = dt.date.fromisoformat(sys.argv[1]) if len(sys.argv) > 1 else dt.date.today()
def wd(n):  # n working days ago
    d = TODAY
    while n > 0:
        d -= dt.timedelta(days=1)
        if d.weekday() < 5: n -= 1
    return d.isoformat()
def wfw(n):
    d = TODAY
    while n > 0:
        d += dt.timedelta(days=1)
        if d.weekday() < 5: n -= 1
    return d.isoformat()

D_H = ['RFQ ID','Package ID','Sub ID','Subcontractor','Trade','Ready to invite?','Approved to send (Y)','Date sent','Quote due','Status','Response date','Quote ex-GST','Reminder 1 due','Reminder 1 sent','Reminder 2 due','Reminder 2 sent','Chase action today','Days to respond','Quote file / email link','Notes','Call 1 done','Call 2 done','Email 3 sent','Final email sent','Gmail thread ID','Gmail message ID','Automation log']
B_H = ['Sub ID','Company name','ABN','Primary trade','Second trade','Regions served','Contact name','Email','Phone','Source','Consent status','Consent date / evidence','Licence / registration no.','Public liability expiry','PL cover ($m)','WorkCover / WorkSafe Vic','SWMS on file','Min job size ($)','Capacity',"Related party (Tam's business)",'Do not contact','Invites sent (auto)','Quotes returned (auto)','Avg working days to quote (auto)','Quote rate','Insurance status','Ready to invite','Notes']
P_H = ['Package ID','Job no.','Builder ID','Trade code','Trade','Price type','RFQs sent date','Invites sent','Quotes received','Min quotes met','Delivered date','Turnaround days','Tam minutes','Status','Price override','Fee ex-GST','GST','Total inc GST','Invoice no.','Paid','Notes','RFQ due date']
J_H = ['Job no.','Builder ID','Builder name','Project name','Suburb','Builder estimator','Tender close date','Docs received date','Quotes due to builder','Docs folder link','Stage']

def row(H, **kv):
    return [kv.get(h, '') for h in H]
def sub(i, name, contact, email, ready='YES', dnc='N', consent='Existing relationship'):
    return row(B_H, **{'Sub ID': f'SUB-{i:04d}', 'Company name': name, 'Contact name': contact, 'Email': email, 'Phone': '0400 000 00' + str(i % 10),
                       'Consent status': consent, 'Do not contact': dnc, 'Ready to invite': ready})
PK = 'WQ-2026-0001-PAINT'
def rfq(s, **kv):
    base = {'RFQ ID': f'{PK}-SUB-{s:04d}', 'Package ID': PK, 'Sub ID': f'SUB-{s:04d}', 'Trade': 'PAINT'}
    base.update(kv); return row(D_H, **base)
due = serial(wfw(8))
TABS = {
  'D_RFQ_Log': [D_H,
    rfq(1, **{'Approved to send (Y)': 'Y', 'Quote due': due}),                                   # 5 send
    rfq(2, **{'Approved to send (Y)': 'Y', 'Quote due': due}),                                   # 6 blocked: do not contact
    rfq(3, **{'Approved to send (Y)': 'y', 'Quote due': serial(wfw(1))}),                         # 7 blocked: due too soon
    rfq(4, **{'Date sent': serial(wd(2)), 'Quote due': due, 'Status': 'Invited', 'Chase action today': 'SEND REMINDER 1', 'Gmail thread ID': 'T8', 'Gmail message ID': '<orig8@mail.gmail.com>'}),
    rfq(5, **{'Date sent': serial(wd(4)), 'Quote due': due, 'Status': 'Invited', 'Chase action today': 'SEND REMINDER 2', 'Gmail thread ID': 'T9'}),
    rfq(6, **{'Date sent': serial(wd(5)), 'Quote due': serial(wfw(1)), 'Status': 'Invited', 'Chase action today': 'CALL 1', 'Gmail thread ID': 'T10'}),
    rfq(7, **{'Date sent': serial(wd(11)), 'Quote due': due, 'Status': 'Invited', 'Chase action today': 'MARK NO RESPONSE', 'Gmail thread ID': 'T11'}),
    rfq(8, **{'Date sent': serial(wd(1)), 'Quote due': due, 'Status': 'Invited', 'Gmail thread ID': 'T12'}),
    rfq(9, **{'Date sent': serial(wd(1)), 'Quote due': due, 'Status': 'Invited', 'Gmail thread ID': 'T13'}),
    rfq(10, **{'Date sent': serial(wd(1)), 'Quote due': due, 'Status': 'Invited', 'Gmail thread ID': 'T14'}),
    rfq(11, **{'Approved to send (Y)': 'Y'}),                                                     # 15 found already in Sent (due from package)
    rfq(12, **{'Date sent': serial(wd(3)), 'Quote due': due, 'Status': 'Will quote', 'Gmail thread ID': 'T16'}),
  ],
  'B_Subcontractors': [B_H] + [sub(i, f'Test Painters {i} Pty Ltd', 'Sam Smith' if i % 2 else '', f'quotes{i}@painters{i}.example') for i in range(1, 13)],
  'C_Packages': [P_H, row(P_H, **{'Package ID': PK, 'Job no.': 'WQ-2026-0001', 'Trade code': 'PAINT', 'Trade': 'Painting', 'Status': 'RFQs sent', 'RFQ due date': due})],
  'C_Jobs': [J_H, row(J_H, **{'Job no.': 'WQ-2026-0001', 'Project name': 'Test Gym Fitout', 'Suburb': 'Broadmeadows', 'Docs folder link': 'https://drive.google.com/drive/folders/TESTFOLDER'})],
}
TABS['B_Subcontractors'][2][B_H.index('Do not contact')] = 'Y'
TABS['B_Subcontractors'][2][B_H.index('Ready to invite')] = 'NO'

def b64u(s): return base64.urlsafe_b64encode(s.encode()).decode().rstrip('=')
SUBS = {f'T{n}': f'quotes{s}@painters{s}.example' for n, s in [(8, 4), (9, 5), (10, 6), (11, 7), (12, 8), (13, 9), (14, 10), (16, 12)]}
INBOX = {
  'M12': ('T12', 'quotes8@painters8.example', 'Thanks but we are flat out until March, will have to pass on this one.\n\nOn Mon, 7 Dec 2026 Tam Le wrote:\n> We are pricing...'),
  'M13': ('T13', 'quotes9@painters9.example', 'Please unsubscribe us from these emails.'),
  'M14': ('T14', 'office@painters10.example', 'Hi Tam, is the ceiling paint to the gym floor included or by others? Also can we get access on a Saturday for a site look?\nCheers'),
  'MX': ('TX', 'someone@other.example', 'Unrelated newsletter'),
}
SENT = []; SHEET_WRITES = []; DRAFTS = []; MODIFIED = []; CLAUDE = []

class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def reply(self, obj, code=200):
        b = json.dumps(obj).encode(); self.send_response(code); self.send_header('Content-Type', 'application/json'); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_GET(self):
        u = urlparse(self.path); q = parse_qs(u.query); p = unquote(u.path)
        LOG.append(('GET', p, q))
        if p.endswith('values:batchGet'):
            vr = []
            for r in q['ranges']:
                tab = r.split('!')[0]; vr.append({'range': f"{tab}!A4:AZ1004", 'majorDimension': 'ROWS', 'values': TABS[tab]})
            return self.reply({'spreadsheetId': 'x', 'valueRanges': vr})
        if p == '/gmail/users/me/labels':
            return self.reply({'labels': [{'id': 'INBOX', 'name': 'INBOX'}, {'id': 'Label_99', 'name': 'wq-processed'}]})
        if p == '/gmail/users/me/messages':
            qq = q.get('q', [''])[0]
            if qq.startswith('in:sent'):
                if f'{PK}-SUB-0011' in qq: return self.reply({'messages': [{'id': 'S15', 'threadId': 'T15'}], 'resultSizeEstimate': 1})
                return self.reply({'resultSizeEstimate': 0})
            if qq.startswith('in:inbox'):
                return self.reply({'messages': [{'id': k, 'threadId': v[0]} for k, v in INBOX.items()], 'resultSizeEstimate': 4})
        m = re.match(r'/gmail/users/me/messages/([^/]+)$', p)
        if m:
            mid = m.group(1)
            if mid in INBOX:
                tid, frm, body = INBOX[mid]
                return self.reply({'id': mid, 'threadId': tid, 'payload': {'mimeType': 'multipart/mixed', 'headers': [{'name': 'From', 'value': f'Painter <{frm}>'}, {'name': 'Subject', 'value': f'Re: Quote request [{PK}]'}, {'name': 'Message-ID', 'value': f'<{mid}@x>'}],
                    'parts': [{'mimeType': 'text/plain', 'body': {'data': b64u(body)}}]}})
            return self.reply({'id': mid, 'payload': {'headers': [{'name': 'Message-Id', 'value': f'<sent-{mid}@mail.gmail.com>'}]}})
        m = re.match(r'/gmail/users/me/threads/([^/]+)$', p)
        if m:
            tid = m.group(1)
            msgs = [{'id': 'o', 'payload': {'headers': [{'name': 'From', 'value': 'Tam Le | WeQuote <tam@wequote.com.au>'}]}}]
            if tid == 'T9': msgs.append({'id': 'r', 'payload': {'headers': [{'name': 'From', 'value': SUBS['T9']}]}})
            return self.reply({'id': tid, 'messages': msgs})
        self.reply({'error': 'not mocked ' + p}, 404)
    def do_POST(self):
        u = urlparse(self.path); p = unquote(u.path)
        body = json.loads(self.rfile.read(int(self.headers.get('Content-Length', 0))) or b'{}')
        LOG.append(('POST', p, body))
        if p.endswith('values:batchUpdate'):
            SHEET_WRITES.append(body); return self.reply({'totalUpdatedCells': len(body['data'])})
        if p == '/gmail/users/me/messages/send':
            raw = base64.urlsafe_b64decode(body['raw'] + '==').decode()
            SENT.append({'raw': raw, 'threadId': body.get('threadId')}); n = len(SENT)
            return self.reply({'id': f'NEW{n}', 'threadId': body.get('threadId') or f'NT{n}'})
        if p.endswith('/modify'):
            MODIFIED.append((p, body)); return self.reply({'id': 'ok'})
        if p == '/gmail/users/me/drafts':
            DRAFTS.append(body); return self.reply({'id': 'D1'})
        if p == '/anthropic/v1/messages':
            CLAUDE.append(body)
            txt = body['messages'][0]['content']
            em = txt.split('<email>')[1]
            if 'pass on this' in em: c = {'category': 'declined', 'confidence': 0.95, 'summary': 'Too busy, declining.', 'question_text': '', 'draft_reply': ''}
            elif 'unsubscribe' in em: c = {'category': 'other', 'confidence': 0.5, 'summary': 'Asks to stop.', 'question_text': '', 'draft_reply': ''}
            else: c = {'category': 'question', 'confidence': 0.9, 'summary': 'Asks about ceiling paint and Saturday access.', 'question_text': 'Is ceiling paint included? Saturday site access?', 'draft_reply': 'Ceiling paint is [TAM: check A510 finishes schedule]. Saturday access: [TAM: confirm with builder].'}
            return self.reply({'id': 'msg', 'type': 'message', 'stop_reason': 'end_turn', 'content': [{'type': 'thinking', 'thinking': ''}, {'type': 'text', 'text': json.dumps(c)}]})
        self.reply({'error': 'not mocked ' + p}, 404)
    def do_DELETE(self): self.reply({})

if __name__ == '__main__':
    import threading, signal
    srv = HTTPServer(('127.0.0.1', 8899), H)
    def dump(*a):
        json.dump({'sent': SENT, 'writes': SHEET_WRITES, 'drafts': DRAFTS, 'modified': MODIFIED, 'claude': CLAUDE}, open(sys.argv[2], 'w'), indent=1, default=str)
        sys.exit(0)
    signal.signal(signal.SIGTERM, dump)
    srv.serve_forever()
