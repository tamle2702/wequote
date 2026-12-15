#!/usr/bin/env python3
"""Add the online payment flow (demo) to WeQuote website V6.

Usage: python3 -I payments.py <V6.dc.html in> <V6.dc.html out>
Idempotent guard: refuses to run twice (looks for the PAYMENTS marker).
Patches the live file in place by anchors, so it can be re-run on a
freshly downloaded V6 if other threads have edited it meanwhile.
"""
import sys

src, dst = sys.argv[1], sys.argv[2]
h = open(src, encoding='utf-8').read()
if '<!-- PAYMENTS -->' in h:
    sys.exit('already patched')


def rep(old, new, count=1, every=False):
    global h
    n = h.count(old)
    if n == 0 or (not every and n != count):
        sys.exit('anchor problem (%d found): %r' % (n, old[:90]))
    h = h.replace(old, new)


CSS = r"""
.pyWrap{max-width:860px;margin:0 auto;padding:40px 24px 80px;box-sizing:border-box}
.pySteps{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 22px}
.pyStep{font-size:13px;font-weight:700;border-radius:999px;padding:7px 13px;border:1.5px solid #F1DAD9;background:#fff;color:#8A5A58}
.pyCard{background:#fff;border:1.5px solid #F1DAD9;border-radius:24px;padding:26px}
.pyRow{display:flex;justify-content:space-between;gap:14px;padding:12px 0;border-bottom:1px solid #F4E4E3;font-size:15px}
.pyRow span:last-child{font-weight:700;text-align:right;white-space:nowrap}
.pyMeth{display:flex;align-items:flex-start;gap:14px;width:100%;text-align:left;border-radius:18px;padding:16px 18px;cursor:pointer;font:inherit;min-height:44px}
.pyDot{flex:0 0 22px;height:22px;border-radius:50%;box-sizing:border-box;margin-top:2px}
.pyGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.pyMono{font-family:'JetBrains Mono',ui-monospace,monospace;font-weight:700;letter-spacing:.02em}
.pyExpress{flex:1 1 160px;min-height:48px;border-radius:12px;border:0;background:#1A1A1A;color:#fff;font:800 16px 'Plus Jakarta Sans',sans-serif;cursor:pointer}
.pyLock{display:flex;align-items:center;gap:8px;font-size:13px;color:#5A4A49;font-weight:600}
@media (max-width:760px){.pyWrap{padding:28px 16px 60px}.pyCard{padding:20px 16px}.pyGrid{grid-template-columns:minmax(0,1fr)}.pyH1{font-size:34px !important}}
"""
rep('</style>\n</helmet>\n<div class="wq"', CSS + '</style>\n</helmet>\n<div class="wq"')

LOCK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1C7C3C" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>'
PILL = '<div style="display: inline-block; font-size: 13px; font-weight: 700; color: #B3141A; background: #FFE9E8; border-radius: 999px; padding: 6px 12px; margin-bottom: 14px">DEMO · no real payment is taken</div>'
ERR = '<sc-if value="{{ payHasErr }}" hint-placeholder-val="{{ false }}"><div role="alert" style="color: #B3141A; font-weight: 700; font-size: 14px; margin: 4px 0 12px">{{ payErr }}</div></sc-if>'
SUMMARY = """<div class="pyCard" style="padding: 8px 26px 18px">
<div style="display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px; padding: 16px 0 8px"><div><div style="font-size: 12.5px; font-weight: 800; color: #E8262C; letter-spacing: .08em">INVOICE FOR</div><div style="font-weight: 800; font-size: 18px">{{ payJobName }}</div></div><div style="text-align: right"><div style="font-size: 12.5px; font-weight: 800; color: #8A5A58; letter-spacing: .08em">REFERENCE</div><div class="pyMono" style="font-size: 17px">{{ payRefShow }}</div></div></div>
<sc-for list="{{ payLines }}" as="l" hint-placeholder-count="3"><div class="pyRow"><span>{{ l.name }}<br><span style="font-weight: 500; font-size: 13px; color: #7A6463">{{ l.sub }}</span></span><span>{{ l.amt }}</span></div></sc-for>
<div class="pyRow"><span>Subtotal</span><span>{{ paySub }}</span></div>
<div class="pyRow"><span>GST<br><span style="font-weight: 500; font-size: 13px; color: #7A6463">{{ payGstNote }}</span></span><span>{{ payGst }}</span></div>
<div style="display: flex; justify-content: space-between; align-items: flex-end; padding-top: 14px"><span style="font-weight: 800; font-size: 13px; letter-spacing: .08em">TOTAL DUE</span><span class="h" style="font-size: 36px; line-height: 1; color: #E8262C">{{ payTotal }}</span></div>
</div>"""

PAY = """<!-- PAYMENTS -->
<sc-if value="{{ isPay }}" hint-placeholder-val="{{ false }}">
<div class="pyWrap">
""" + PILL + """
<div class="pySteps" aria-label="Payment steps"><sc-for list="{{ paySteps }}" as="p" hint-placeholder-count="4"><span class="pyStep" style="background: {{ p.bg }}; color: {{ p.fg }}; border-color: {{ p.bd }}">{{ p.label }}</span></sc-for></div>

<sc-if value="{{ payIsFind }}" hint-placeholder-val="{{ true }}">
<h1 class="h pyH1" style="font-size: 44px; line-height: 1.02; margin: 0 0 10px">Pay a WeQuote invoice</h1>
<p style="margin: 0 0 24px; font-size: 17px; color: #5A4A49">Pop in the reference from your quote or payment email. It looks like WQ-2026-0042.</p>
<div class="pyCard">
<div class="pgRow"><label class="pgLab">Job reference<input class="pgIn2 pyMono" value="{{ payRef }}" onInput="{{ setPayRef }}" placeholder="WQ-2026-0042" autocomplete="off"></label><label class="pgLab">Email the quote went to<input class="pgIn2" type="email" value="{{ payEmail }}" onInput="{{ setPayEmail }}" placeholder="you@company.com.au" autocomplete="email"></label></div>
""" + ERR + """
<div style="display: flex; flex-wrap: wrap; gap: 14px; align-items: center"><button class="btn" onClick="{{ payFind }}" style="background: #E8262C; color: #FFFFFF">Find my invoice →</button><button class="pgLink" onClick="{{ payUseSample }}">Demo: open a sample invoice</button></div>
</div>
<p style="font-size: 14px; color: #5A4A49; margin: 18px 4px 0">Can't find your reference? Email <a href="mailto:accounts@wequote.com.au" style="color: #E8262C; font-weight: 700">accounts@wequote.com.au</a> and we'll send a fresh payment link.</p>
</sc-if>

<sc-if value="{{ payIsReview }}" hint-placeholder-val="{{ false }}">
<button class="ghost" onClick="{{ payBackFind }}" style="padding-left: 0; margin-bottom: 6px">← {{ payBackLabel }}</button>
<h1 class="h pyH1" style="font-size: 44px; line-height: 1.02; margin: 0 0 20px">Review and pay</h1>
""" + SUMMARY + """
<div class="pyCard" style="margin-top: 18px">
<h2 class="h" style="font-size: 24px; margin: 0 0 14px">How would you like to pay?</h2>
<div style="display: flex; flex-direction: column; gap: 10px">
<sc-for list="{{ payMethods }}" as="m" hint-placeholder-count="3"><button class="pyMeth" onClick="{{ m.pick }}" aria-pressed="{{ m.on }}" style="background: {{ m.bg }}; border: 2px solid {{ m.bd }}; color: #1A1A1A"><span class="pyDot" style="border: {{ m.ring }}"></span><span style="flex: 1; min-width: 0"><span style="display: block; font-weight: 800; font-size: 17px">{{ m.name }}</span><span style="display: block; font-size: 14px; color: #5A4A49; margin-top: 2px">{{ m.hint }}</span></span><span style="font-size: 12.5px; font-weight: 700; color: #1C7C3C; white-space: nowrap">{{ m.tag }}</span></button></sc-for>
</div>
<div style="font-size: 13.5px; color: #5A4A49; margin: 14px 2px 0">No card surcharges. Regular client? Ask about paying on 14-day account terms instead.</div>
<label style="display: flex; gap: 10px; align-items: flex-start; margin: 18px 0 6px; font-size: 14px; color: #3F3434; cursor: pointer"><input type="checkbox" checked="{{ payAgree }}" onChange="{{ togglePayAgree }}" style="width: 20px; height: 20px; accent-color: #E8262C; margin-top: 1px"><span>I agree to WeQuote's terms of service, including the under-3-quotes refund. On the live site this links to the full terms.</span></label>
""" + ERR + """
<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 14px; margin-top: 12px"><button class="btn" onClick="{{ payContinue }}" style="background: #E8262C; color: #FFFFFF; opacity: {{ payGoOpacity }}">{{ payGoLabel }}</button><span class="pyLock">""" + LOCK + """Payments handled by Stripe. We never see your full card number.</span></div>
</div>
</sc-if>

<sc-if value="{{ payIsCard }}" hint-placeholder-val="{{ false }}">
<button class="ghost" onClick="{{ payBackReview }}" style="padding-left: 0; margin-bottom: 6px">← Change payment method</button>
<h1 class="h pyH1" style="font-size: 40px; line-height: 1.02; margin: 0 0 8px">Pay {{ payTotal }} by card</h1>
<p style="margin: 0 0 20px; font-size: 15.5px; color: #5A4A49">{{ payJobName }} · <span class="pyMono">{{ payRefShow }}</span></p>
<div class="pyCard">
<div style="display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 16px"><button class="pyExpress" onClick="{{ payExpressA }}">Apple Pay</button><button class="pyExpress" onClick="{{ payExpressG }}">Google Pay</button></div>
<div style="display: flex; align-items: center; gap: 12px; color: #8A5A58; font-size: 13px; font-weight: 700; margin: 0 0 14px"><span style="flex: 1; height: 1.5px; background: #F1DAD9"></span>OR PAY WITH CARD<span style="flex: 1; height: 1.5px; background: #F1DAD9"></span></div>
<label class="pgLab">Email for your receipt<input class="pgIn2" type="email" value="{{ payEmail }}" onInput="{{ setPayEmail }}" autocomplete="email"></label>
<label class="pgLab">Card number<input class="pgIn2 pyMono" inputmode="numeric" autocomplete="cc-number" value="{{ pcNum }}" onInput="{{ setPcNum }}" placeholder="1234 1234 1234 1234"></label>
<div class="pgRow"><label class="pgLab">Expiry<input class="pgIn2 pyMono" inputmode="numeric" autocomplete="cc-exp" value="{{ pcExp }}" onInput="{{ setPcExp }}" placeholder="MM / YY"></label><label class="pgLab">CVC<input class="pgIn2 pyMono" inputmode="numeric" autocomplete="cc-csc" value="{{ pcCvc }}" onInput="{{ setPcCvc }}" placeholder="123"></label></div>
<label class="pgLab">Name on card<input class="pgIn2" autocomplete="cc-name" value="{{ pcName }}" onInput="{{ setPcName }}"></label>
""" + ERR + """
<button class="btn" onClick="{{ payCardSubmit }}" style="background: #E8262C; color: #FFFFFF; width: 100%; opacity: {{ payBusyOpacity }}">{{ payCardLabel }}</button>
<div class="pyLock" style="margin-top: 12px">""" + LOCK + """On the live site this is Stripe's secure checkout. Card details go straight to Stripe, never to WeQuote.</div>
<div style="margin-top: 14px; background: #FFE9E8; border-radius: 14px; padding: 12px 14px; font-size: 13.5px; color: #4A3D3C"><b>Demo cards:</b> <span class="pyMono">4242 4242 4242 4242</span> pays, <span class="pyMono">4000 0000 0000 0002</span> is declined. Any future expiry, any CVC.</div>
</div>
</sc-if>

<sc-if value="{{ payIsPayto }}" hint-placeholder-val="{{ false }}">
<button class="ghost" onClick="{{ payBackReview }}" style="padding-left: 0; margin-bottom: 6px">← Change payment method</button>
<h1 class="h pyH1" style="font-size: 40px; line-height: 1.02; margin: 0 0 8px">Pay {{ payTotal }} from your bank account</h1>
<p style="margin: 0 0 20px; font-size: 15.5px; color: #5A4A49">PayTo sends a request to your banking app. You approve it there, and the money moves straight away. No card needed.</p>
<div class="pyCard">
<sc-if value="{{ paytoNotWaiting }}" hint-placeholder-val="{{ true }}">
<label class="pgLab">Account name<input class="pgIn2" value="{{ ptName }}" onInput="{{ setPtName }}" placeholder="Business or account holder name"></label>
<label class="pgLab">PayID (email, mobile or ABN), or BSB and account number<input class="pgIn2 pyMono" value="{{ ptId }}" onInput="{{ setPtId }}" placeholder="accounts@yourcompany.com.au or 063-000 12345678"></label>
""" + ERR + """
<button class="btn" onClick="{{ paytoSend }}" style="background: #E8262C; color: #FFFFFF; width: 100%">Send PayTo request for {{ payTotal }}</button>
<div class="pyLock" style="margin-top: 12px">""" + LOCK + """One-off payment for this invoice only. It isn't an ongoing debit.</div>
</sc-if>
<sc-if value="{{ paytoWaiting }}" hint-placeholder-val="{{ false }}">
<div style="text-align: center; padding: 10px 4px">
<div class="pgMono" style="margin: 0 auto 14px">⏳</div>
<div class="h" style="font-size: 26px; margin-bottom: 8px">Check your banking app</div>
<p class="pgP" style="margin: 0 0 18px">Approve the request from WeQuote for {{ payTotal }}. This page updates by itself once you do.</p>
<button class="btn" onClick="{{ paytoApprove }}" style="background: #1A1A1A; color: #FFFFFF">Demo: approve in the bank app</button>
</div>
</sc-if>
</div>
</sc-if>

<sc-if value="{{ payIsEft }}" hint-placeholder-val="{{ false }}">
<button class="ghost" onClick="{{ payBackReview }}" style="padding-left: 0; margin-bottom: 6px">← Change payment method</button>
<h1 class="h pyH1" style="font-size: 40px; line-height: 1.02; margin: 0 0 8px">Pay {{ payTotal }} by bank transfer</h1>
<p style="margin: 0 0 20px; font-size: 15.5px; color: #5A4A49">Use these details in your online banking. Please quote the reference so we can match it.</p>
<div class="pyCard">
<div class="pyRow"><span>Amount</span><span>{{ payTotal }}</span></div>
<div class="pyRow"><span>Reference</span><span class="pyMono">{{ payRefShow }}</span></div>
<div class="pyRow"><span>BSB and account</span><span>On your invoice</span></div>
<div style="font-size: 13.5px; color: #5A4A49; margin: 14px 0 16px">Transfers take 1 to 2 business days to clear. We'll email your receipt when it lands. Card or PayTo is faster if your deadline is tight.</div>
<button class="btn" onClick="{{ eftSent }}" style="background: #E8262C; color: #FFFFFF; width: 100%">I've sent the transfer</button>
</div>
</sc-if>

<sc-if value="{{ payIsPending }}" hint-placeholder-val="{{ false }}">
<div style="text-align: center; padding-top: 20px">
<div style="width: 84px; height: 84px; border-radius: 50%; background: #F59E0B; color: #1A1A1A; font-size: 40px; font-weight: 800; display: flex; align-items: center; justify-content: center; margin: 0 auto 22px">…</div>
<h1 class="h pyH1" style="font-size: 40px; line-height: 1.05; margin: 0 0 12px">Thanks, we'll watch for it.</h1>
<p style="font-size: 17px; color: #5A4A49; max-width: 560px; margin: 0 auto 8px">Once {{ payTotal }} with reference <span class="pyMono">{{ payRefShow }}</span> clears, we'll email your receipt to {{ payEmailShow }} and get started.</p>
<p style="font-size: 14px; color: #8A5A58; margin: 0 0 26px">Demo only: nothing was sent.</p>
<button class="btn" onClick="{{ payDoneHome }}" style="background: #1A1A1A; color: #FFFFFF">Back to the site</button>
</div>
</sc-if>

<sc-if value="{{ payIsPaid }}" hint-placeholder-val="{{ false }}">
<div style="text-align: center; padding-top: 10px; margin-bottom: 24px">
<div style="width: 84px; height: 84px; border-radius: 50%; background: #1C7C3C; color: #FFFFFF; font-size: 44px; font-weight: 800; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px">✓</div>
<h1 class="h pyH1" style="font-size: 44px; line-height: 1.05; margin: 0 0 10px">Paid. Thanks{{ payFirst }}.</h1>
<p style="font-size: 17px; color: #5A4A49; margin: 0">We'll get your RFQs moving. Your receipt is on its way to {{ payEmailShow }}.</p>
</div>
<div class="pyCard">
<div style="font-size: 12.5px; font-weight: 800; color: #E8262C; letter-spacing: .08em; margin-bottom: 4px">RECEIPT</div>
<div class="pyRow"><span>Receipt number</span><span class="pyMono">{{ payReceipt }}</span></div>
<div class="pyRow"><span>Job</span><span>{{ payJobName }} · <span class="pyMono">{{ payRefShow }}</span></span></div>
<div class="pyRow"><span>Amount paid</span><span>{{ payTotal }}</span></div>
<div class="pyRow"><span>Paid by</span><span>{{ payPaidBy }}</span></div>
<div class="pyRow"><span>Date</span><span>{{ payDate }}</span></div>
<div style="font-size: 13.5px; color: #5A4A49; margin-top: 14px; line-height: 1.55">{{ payReceiptNote }}</div>
</div>
<div class="pyCard" style="margin-top: 16px">
<h2 class="h" style="font-size: 22px; margin: 0 0 10px">What happens next</h2>
<div style="display: flex; flex-direction: column; gap: 8px; font-size: 15px; color: #3F3434"><div>1. RFQs go out to subbies within 1 business day.</div><div>2. We chase every reply. You don't lift a finger.</div><div>3. Compared quotes land in your inbox by your deadline.</div><div>4. Fewer than 3 quotes on a trade? We refund the difference to the same card or account within 5 business days.</div></div>
</div>
<p style="font-size: 14px; color: #8A5A58; margin: 18px 0 20px; text-align: center">Demo only: no payment was taken and no receipt was sent.</p>
<div style="text-align: center"><button class="btn" onClick="{{ payDoneHome }}" style="background: #1A1A1A; color: #FFFFFF">Back to the site</button></div>
</sc-if>
</div>
<section style="background: #E8262C; color: #FFFFFF"><div class="pgIn" style="padding-top: 30px; padding-bottom: 26px; text-align: center"><div style="font-size: 14px; opacity: .92">WeQuote · Melbourne, Victoria · <a href="mailto:accounts@wequote.com.au" style="color: #FFFFFF; font-weight: 700">accounts@wequote.com.au</a></div><div class="pgFootLinks"><button onClick="{{ goHomeTop }}">Home</button><button onClick="{{ goContact }}">Contact</button><button onClick="{{ goFaq }}">FAQ</button></div></div></section>
</sc-if>
"""
rep('<sc-if value="{{ isQuote }}" hint-placeholder-val="{{ false }}">\n<div style="min-height: 100vh">', PAY + '<sc-if value="{{ isQuote }}" hint-placeholder-val="{{ false }}">\n<div style="min-height: 100vh">')

# Entry points: footers, mobile menu, contact page, done screen
rep('<button onClick="{{ goFaq }}">FAQ</button></div>', '<button onClick="{{ goFaq }}">FAQ</button><button onClick="{{ goPay }}">Pay an invoice</button></div>', every=True)
rep('<button onClick="{{ goContact }}">Contact</button><button onClick="{{ goFaq }}">FAQ</button>\n</div></sc-if>',
    '<button onClick="{{ goContact }}">Contact</button><button onClick="{{ goFaq }}">FAQ</button><button onClick="{{ goPay }}">Pay an invoice</button>\n</div></sc-if>')
rep('<div class="pgCN">Invoices and payments.</div>', '<div class="pgCN">Invoices and payments. Got a WeQuote reference? <button class="pgLink" onClick="{{ goPay }}">Pay online</button></div>')
rep('<p style="margin: 0 0 18px; color: #5A4A49; font-size: 15px">We\'ll confirm the deadline within 2 business hours, then send a payment link. No payment is taken now.</p>',
    '<p style="margin: 0 0 18px; color: #5A4A49; font-size: 15px">We\'ll confirm the deadline within 2 business hours, then email a secure payment link. Pay by card, Apple Pay, Google Pay or bank account. No payment is taken now.</p>')
rep('<p style="font-size: 14px; color: #8A5A58; margin: 0 0 26px">Demo only: nothing was sent and no payment was taken.</p>\n<button class="btn" onClick="{{ restart }}" style="background: #1A1A1A; color: #FFFFFF">Start another job</button>',
    '<p style="font-size: 14px; color: #8A5A58; margin: 0 0 26px">Demo only: nothing was sent and no payment was taken.</p>\n<div style="display: flex; flex-wrap: wrap; gap: 12px; justify-content: center"><sc-if value="{{ canPayPreview }}" hint-placeholder-val="{{ true }}"><button class="btn" onClick="{{ goPayFromQuiz }}" style="background: #E8262C; color: #FFFFFF">Preview the payment page →</button></sc-if><button class="btn" onClick="{{ restart }}" style="background: #1A1A1A; color: #FFFFFF">Start another job</button></div>')
rep('After we\'ve confirmed your deadline. We send a payment link within 2 business hours of your request, and nothing is charged up front.',
    'Once we\'ve confirmed your deadline, we email a secure payment link within 2 business hours. Pay online by card, Apple Pay, Google Pay or straight from your bank account with PayTo, with no card surcharge. Regular clients can pay on 14-day account terms. If a trade gets fewer than 3 quotes, we refund the difference.')

# Tweak + logic
rep("data-props='{", "data-props='{\"gstRegistered\":{\"editor\":\"boolean\",\"default\":false},")
rep('return Object.assign(this.chatVals(), this.pageVals(), {', 'return Object.assign(this.chatVals(), this.pageVals(), this.payVals(), {')

JS = r"""
  // ---------- PAYMENTS (demo). Live version: Stripe Checkout link per job, created by n8n. ----------
  luhn(d) { let s = 0, alt = false; for (let i = d.length - 1; i >= 0; i--) { let n = +d[i]; if (alt) { n *= 2; if (n > 9) n -= 9; } s += n; alt = !alt; } return s % 10 === 0; }
  payJob() {
    const s = this.state;
    if (s.payFromQuiz) {
      const ls = this.price().filter((l) => !l.call);
      return { name: (s.ptype || 'Your tender') + (s.size ? ' · ' + s.size + (s.size.indexOf('know') < 0 ? ' m²' : '') : ''), lines: ls.map((l) => ({ name: l.t.name, sub: l.tr.name + (l.tr.sur ? ' +$' + l.tr.sur : '') + (l.sub ? ' · ' + l.sub : ''), amt: l.total })) };
    }
    return { name: 'Sample job · Office fitout, Level 3', lines: [
      { name: 'Painting', sub: 'Standard · 10+ working days', amt: 295 },
      { name: 'Plasterboard & ceilings', sub: 'Standard · 10+ working days', amt: 295 },
      { name: 'Builders clean', sub: 'Final clean · Standard', amt: 195 }] };
  }
  payVals() {
    const s = this.state, step = s.payStep || 'find', job = this.payJob(), reg = !!(this.props.gstRegistered ?? false);
    const sub = job.lines.reduce((a, l) => a + l.amt, 0), gst = reg ? Math.round(sub * 10) / 100 : 0, tot = sub + gst;
    const m2 = (n) => '$' + n.toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const err = (t) => this.setState({ payErr: t });
    const okEmail = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test((s.payEmail || '').trim());
    const meth = s.payMethod || 'card', busy = !!s.payBusy;
    const at = { find: 0, review: 1, card: 2, payto: 2, eft: 2, pending: 3, paid: 3 }[step] || 0;
    const stepNames = ['1 · Find invoice', '2 · Review', '3 · Pay', '4 · Receipt'];
    const pay = (by) => { this.setState({ payBusy: true, payErr: '' }); clearTimeout(this.payT); this.payT = setTimeout(() => { this.setState({ payBusy: false, payStep: 'paid', payPaidBy: by, payReceipt: 'RC-' + String(Date.now()).slice(-6) }); try { window.scrollTo(0, 0); } catch (e) {} }, 1300); };
    const to = (st) => { this.setState({ payStep: st, payErr: '' }); try { window.scrollTo(0, 0); } catch (e) {} };
    const METHODS = [
      ['card', 'Card, Apple Pay or Google Pay', 'Visa, Mastercard or Amex. Paid instantly.', 'Instant'],
      ['payto', 'Bank account (PayTo)', 'Approve once in your banking app. No card needed.', 'Usually instant'],
      ['eft', 'Bank transfer', 'Pay from online banking with your reference.', '1–2 days']];
    const goLabel = meth === 'card' ? 'Continue to pay ' + m2(tot) : meth === 'payto' ? 'Continue with PayTo' : 'Show transfer details';
    const fmtNum = (v) => v.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
    const fmtExp = (v) => { const d = v.replace(/\D/g, '').slice(0, 4); return d.length > 2 ? d.slice(0, 2) + ' / ' + d.slice(2) : d; };
    return {
      isPay: s.screen === 'pay',
      goPay: () => this.toScreen('pay', { menuOpen: false, payStep: 'find', payFromQuiz: false, payErr: '', payBusy: false }),
      canPayPreview: !s.notSure && this.price().some((l) => !l.call),
      goPayFromQuiz: () => this.toScreen('pay', { payStep: 'review', payFromQuiz: true, payRef: 'WQ-2026-' + String(Math.floor(43 + Math.random() * 900)).padStart(4, '0'), payEmail: s.email || '', payErr: '', payAgree: false, payBusy: false }),
      paySteps: stepNames.map((n, i) => ({ label: n, bg: i === at ? '#E8262C' : (i < at ? '#FFE9E8' : '#FFFFFF'), fg: i === at ? '#FFFFFF' : (i < at ? '#B3141A' : '#8A5A58'), bd: i <= at ? '#E8262C' : '#F1DAD9' })),
      payIsFind: step === 'find', payIsReview: step === 'review', payIsCard: step === 'card', payIsPayto: step === 'payto', payIsEft: step === 'eft', payIsPending: step === 'pending', payIsPaid: step === 'paid',
      payRef: s.payRef || '', payEmail: s.payEmail || '', payRefShow: (s.payRef || 'WQ-2026-0042').toUpperCase(),
      setPayRef: (e) => this.setState({ payRef: e.target.value, payErr: '' }), setPayEmail: (e) => this.setState({ payEmail: e.target.value, payErr: '' }),
      payErr: s.payErr || '', payHasErr: !!s.payErr,
      payFind: () => {
        if (!/^WQ-\d{4}-\d{4}$/i.test((s.payRef || '').trim())) return err('That reference doesn’t look right. It should look like WQ-2026-0042.');
        if (!okEmail) return err('Please add the email address the quote was sent to.');
        to('review');
      },
      payUseSample: () => this.setState({ payRef: 'WQ-2026-0042', payEmail: s.payEmail || 'estimator@example.com.au', payFromQuiz: false, payStep: 'review', payErr: '', payAgree: false }),
      payBackFind: () => (s.payFromQuiz ? this.toScreen('quote', { step: this.steps().indexOf('done') }) : to('find')),
      payBackLabel: s.payFromQuiz ? 'Back to your quote' : 'Different invoice',
      payJobName: job.name, payLines: job.lines.map((l) => ({ name: l.name, sub: l.sub, amt: m2(l.amt) })),
      paySub: m2(sub), payGst: m2(gst), payTotal: m2(tot),
      payGstNote: reg ? '10% GST included in the total' : 'Not charged. WeQuote isn’t registered for GST yet.',
      payMethods: METHODS.map((m) => { const on = meth === m[0]; return { name: m[1], hint: m[2], tag: m[3], on: on, bg: on ? '#FFF6F5' : '#FFFFFF', bd: on ? '#E8262C' : '#F1DAD9', ring: on ? '7px solid #E8262C' : '2px solid #D9C3C2', pick: () => this.setState({ payMethod: m[0], payErr: '' }) }; }),
      payAgree: !!s.payAgree, togglePayAgree: () => this.setState({ payAgree: !s.payAgree, payErr: '' }),
      payGoLabel: goLabel, payGoOpacity: s.payAgree ? 1 : 0.55,
      payContinue: () => { if (!s.payAgree) return err('Please tick the box to agree to the terms.'); to(meth); },
      payBackReview: () => { clearTimeout(this.payT); this.setState({ payStep: 'review', payErr: '', payBusy: false, ptWait: false }); },
      pcNum: s.pcNum || '', pcExp: s.pcExp || '', pcCvc: s.pcCvc || '', pcName: s.pcName || '',
      setPcNum: (e) => this.setState({ pcNum: fmtNum(e.target.value), payErr: '' }), setPcExp: (e) => this.setState({ pcExp: fmtExp(e.target.value), payErr: '' }),
      setPcCvc: (e) => this.setState({ pcCvc: e.target.value.replace(/\D/g, '').slice(0, 4), payErr: '' }), setPcName: (e) => this.setState({ pcName: e.target.value, payErr: '' }),
      payBusyOpacity: busy ? 0.6 : 1, payCardLabel: busy ? 'Processing…' : 'Pay ' + m2(tot),
      payCardSubmit: () => {
        if (busy) return;
        const d = (s.pcNum || '').replace(/\D/g, ''), ex = (s.pcExp || '').replace(/\D/g, ''), now = new Date();
        if (!okEmail) return err('Please add an email for your receipt.');
        if (d.length < 15 || !this.luhn(d)) return err('That card number isn’t valid.');
        const mm = +ex.slice(0, 2), yy = 2000 + +ex.slice(2, 4);
        if (ex.length !== 4 || mm < 1 || mm > 12 || yy < now.getFullYear() || (yy === now.getFullYear() && mm < now.getMonth() + 1)) return err('Please check the expiry date.');
        if ((s.pcCvc || '').length < 3) return err('Please check the CVC.');
        if (!(s.pcName || '').trim()) return err('Please add the name on the card.');
        if (d === '4000000000000002') return err('Your card was declined. Try another card, or pay from your bank account with PayTo.');
        pay((d[0] === '4' ? 'Visa' : d[0] === '5' || d[0] === '2' ? 'Mastercard' : d[0] === '3' ? 'Amex' : 'Card') + ' ending ' + d.slice(-4));
      },
      payExpressA: () => { if (!okEmail) return err('Please add an email for your receipt.'); pay('Apple Pay'); },
      payExpressG: () => { if (!okEmail) return err('Please add an email for your receipt.'); pay('Google Pay'); },
      ptName: s.ptName || '', ptId: s.ptId || '',
      setPtName: (e) => this.setState({ ptName: e.target.value, payErr: '' }), setPtId: (e) => this.setState({ ptId: e.target.value, payErr: '' }),
      paytoWaiting: !!s.ptWait, paytoNotWaiting: !s.ptWait,
      paytoSend: () => {
        if (!(s.ptName || '').trim()) return err('Please add the account name.');
        const v = (s.ptId || '').trim(), digits = v.replace(/\D/g, '');
        if (!(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) || digits.length >= 9)) return err('Please add a PayID, or your BSB and account number.');
        this.setState({ ptWait: true, payErr: '' });
      },
      paytoApprove: () => { this.setState({ ptWait: false }); pay('PayTo · ' + (s.ptName || '').trim()); },
      eftSent: () => to('pending'),
      payEmailShow: (s.payEmail || '').trim() || 'your email', payFirst: (s.pcName || s.name || '').trim() ? ', ' + (s.pcName || s.name).trim().split(/\s+/)[0] : '',
      payReceipt: s.payReceipt || 'RC-000000', payPaidBy: s.payPaidBy || '', payDate: this.nice(this.iso(new Date())),
      payReceiptNote: reg ? 'Your tax invoice, showing GST, is emailed with this receipt.' : 'This is a receipt, not a tax invoice. WeQuote isn’t registered for GST yet, so no GST was charged. ABN 11 751 126 196.',
      payDoneHome: () => this.toScreen('home', { payStep: 'find', payFromQuiz: false, pcNum: '', pcExp: '', pcCvc: '', ptWait: false })
    };
  }

"""
rep('  iso(d) { return d.getFullYear()', JS + '  iso(d) { return d.getFullYear()')
rep("componentWillUnmount() { clearTimeout(this.introTimer);", "componentWillUnmount() { clearTimeout(this.payT); clearTimeout(this.introTimer);")

open(dst, 'w', encoding='utf-8').write(h)
print('ok', len(h))
