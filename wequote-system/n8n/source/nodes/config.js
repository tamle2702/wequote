// WeQuote settings. Change values here, then save the workflow. Same block in W2, W3 and W4.
return [{ json: {
  SPREADSHEET_ID: '1bNQRCPdrK0As0_4tf0T2BOPik7BsVnr34iiuNWOjy6E',
  SHEETS_BASE: 'https://sheets.googleapis.com/v4',
  GMAIL_BASE: 'https://gmail.googleapis.com/gmail/v1',
  GMAIL_WEB: 'https://mail.google.com/mail/?authuser=tam@wequote.com.au#all/',
  SENDER_NAME: 'Tam Le',
  SENDER_EMAIL: 'tam@wequote.com.au',
  SENDER_PHONE: '',            // e.g. '04xx xxx xxx' - shown in the email signature when filled
  OWN_DOMAIN: 'wequote.com.au',
  NOTIFY_EMAIL: 'tam@wequote.com.au',
  TEST_MODE: true,             // true = every email goes to TEST_RECIPIENT with [TEST] in the subject. Set false only after the dry run.
  TEST_RECIPIENT: 'tam@wequote.com.au',
  MAX_SENDS_PER_RUN: 15,       // safety cap for W2
  MIN_WORKING_DAYS_TO_DUE: 3,  // W2 will not send an RFQ due sooner than this
  // Victorian public holidays (business.vic.gov.au, checked 07/12/2026). W3 does not run on these. Add the AFL Grand Final Friday 2027 once set.
  HOLIDAYS: ['2026-12-25','2026-12-28','2027-01-01','2027-01-26','2027-03-08','2027-03-26','2027-03-29','2027-06-14','2027-11-02','2027-12-27','2027-12-28'],
  SHUTDOWN_FROM: '',           // e.g. '2026-12-21': W3 sends no reminders from this date...
  SHUTDOWN_TO: '',             // ...to this date inclusive (Christmas shutdown)
  CLAUDE_MODEL: 'claude-opus-5-5',
  PROCESSED_LABEL: 'wq-processed',
} }];
