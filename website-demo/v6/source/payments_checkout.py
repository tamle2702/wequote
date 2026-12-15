#!/usr/bin/env python3
"""Step 2 of V6 payments: pay at checkout straight from the price quiz (no 2-hour wait for a link).
Run AFTER payments.py (and it is safe with build_legal.py applied).
Usage: python3 -I payments_checkout.py <in> <out>
"""
import sys

src, dst = sys.argv[1], sys.argv[2]
h = open(src, encoding='utf-8').read()
if 'PAY-AT-CHECKOUT' in h:
    sys.exit('already patched')


def rep(old, new):
    global h
    n = h.count(old)
    if n != 1:
        sys.exit('anchor problem (%d found): %r' % (n, old[:90]))
    h = h.replace(old, new)


# Result form copy: pay now
rep("<p style=\"margin: 0 0 18px; color: #5A4A49; font-size: 15px\">We'll confirm the deadline within 2 business hours, then email a secure payment link. Pay by card, Apple Pay, Google Pay or bank account. No payment is taken now.</p>",
    "<p style=\"margin: 0 0 18px; color: #5A4A49; font-size: 15px\">{{ formLead }}</p>")
rep("formTitle: allCall || s.notSure ? 'Where should we reach you?' : 'Send me this quote and lock in the deadline',",
    "formTitle: allCall || s.notSure ? 'Where should we reach you?' : 'Book it and lock in your deadline',\n"
    "      formLead: allCall || s.notSure ? 'We\\u2019ll get back to you within 2 business hours. Nothing is charged.' : 'Pay now by card, Apple Pay, Google Pay or bank account and we start straight away. We check every job within 2 business hours. If we can\\u2019t meet your deadline, you get a full refund.',")
rep("submitLabel: allCall ? 'Request a call back' : (s.notSure ? 'Send me suggested trades' : 'Send me this quote'),",
    "submitLabel: allCall ? 'Request a call back' : (s.notSure ? 'Send me suggested trades' : 'Continue to payment \\u2192'),")
rep("submit: () => { if (formOk) this.go(steps.indexOf('done')); else this.set({ tried: true }); },",
    "submit: () => { if (!formOk) return this.set({ tried: true }); if (allCall || s.notSure) return this.go(steps.indexOf('done')); this.payVals().goPayFromQuiz(); }, // PAY-AT-CHECKOUT")

# Pay screen when coming from the quiz
rep("payBackFind: () => (s.payFromQuiz ? this.toScreen('quote', { step: this.steps().indexOf('done') }) : to('find')),",
    "payBackFind: () => (s.payFromQuiz ? this.toScreen('quote', { step: this.steps().indexOf('result') }) : to('find')),")
rep("const stepNames = ['1 · Find invoice', '2 · Review', '3 · Pay', '4 · Receipt'];",
    "const stepNames = [s.payFromQuiz ? '1 · Your price' : '1 · Find invoice', '2 · Review', '3 · Pay', '4 · Receipt'];")
rep("payBackLabel: s.payFromQuiz ? 'Back to your quote' : 'Different invoice',",
    "payBackLabel: s.payFromQuiz ? 'Change answers' : 'Different invoice',\n"
    "      payReviewTitle: s.payFromQuiz ? 'Book and pay' : 'Review and pay',\n"
    "      payNext1: s.payFromQuiz ? '1. Within 2 business hours we check your deadline and confirm by email. Can\\u2019t meet it? Full refund, same day.' : '1. RFQs go out to subbies within 1 business day.',\n"
    "      payNext2: s.payFromQuiz ? '2. RFQs go out to subbies straight after. We chase every reply.' : '2. We chase every reply. You don\\u2019t lift a finger.',")
rep('<h1 class="h pyH1" style="font-size: 44px; line-height: 1.02; margin: 0 0 20px">Review and pay</h1>',
    '<h1 class="h pyH1" style="font-size: 44px; line-height: 1.02; margin: 0 0 20px">{{ payReviewTitle }}</h1>')
rep("<div>1. RFQs go out to subbies within 1 business day.</div><div>2. We chase every reply. You don't lift a finger.</div>",
    "<div>{{ payNext1 }}</div><div>{{ payNext2 }}</div>")
rep("<h1 class=\"h pyH1\" style=\"font-size: 44px; line-height: 1.05; margin: 0 0 10px\">Paid. Thanks{{ payFirst }}.</h1>\n<p style=\"font-size: 17px; color: #5A4A49; margin: 0\">We'll get your RFQs moving. Your receipt is on its way to {{ payEmailShow }}.</p>",
    "<h1 class=\"h pyH1\" style=\"font-size: 44px; line-height: 1.05; margin: 0 0 10px\">{{ payPaidTitle }}</h1>\n<p style=\"font-size: 17px; color: #5A4A49; margin: 0\">Your receipt is on its way to {{ payEmailShow }}.</p>")
rep("payReceipt: s.payReceipt || 'RC-000000',",
    "payPaidTitle: (s.payFromQuiz ? 'Booked and paid. Thanks' : 'Paid. Thanks') + ((s.pcName || s.name || '').trim() ? ', ' + (s.pcName || s.name).trim().split(/\\s+/)[0] : '') + '.',\n"
    "      payReceipt: s.payReceipt || 'RC-000000',")

# Bank transfer at checkout: deadline locks in when it clears
rep("<div style=\"font-size: 13.5px; color: #5A4A49; margin: 14px 0 16px\">Transfers take 1 to 2 business days to clear. We'll email your receipt when it lands. Card or PayTo is faster if your deadline is tight.</div>",
    "<div style=\"font-size: 13.5px; color: #5A4A49; margin: 14px 0 16px\">Transfers take 1 to 2 business days to clear, and we start once it lands. If your deadline is tight, card or PayTo starts the job today.</div>")

# FAQ
rep("Once we've confirmed your deadline, we email a secure payment link within 2 business hours. Pay online by card, Apple Pay, Google Pay or straight from your bank account with PayTo, with no card surcharge.",
    "When you book. Get your price, then pay online by card, Apple Pay, Google Pay or straight from your bank account with PayTo, with no card surcharge. We check your deadline within 2 business hours, and if we can't meet it you get a full refund.")

open(dst, 'w', encoding='utf-8').write(h)
print('ok', len(h))
