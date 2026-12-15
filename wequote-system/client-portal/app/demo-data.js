window.WQ_DEMO = {
 "ok": true,
 "me": {
  "name": "Sam Estimator",
  "email": "estimator@demobuilder.example",
  "company": "Demo Builder Pty Ltd"
 },
 "phases": [
  {
   "key": "received",
   "label": "Received",
   "blurb": "We have your documents and are scoping the package."
  },
  {
   "key": "out",
   "label": "Out to subcontractors",
   "blurb": "Quote requests have gone out to subcontractors."
  },
  {
   "key": "chasing",
   "label": "Chasing and questions",
   "blurb": "We are following up and handling subcontractor questions."
  },
  {
   "key": "comparing",
   "label": "Comparing quotes",
   "blurb": "Quotes are in and we are comparing them like for like."
  },
  {
   "key": "done",
   "label": "Done",
   "blurb": "Your compared quotes have been delivered."
  }
 ],
 "jobs": [
  {
   "jobNo": "WQ-DEMO-0001",
   "project": "Office fit-out, Level 3",
   "suburb": "Richmond",
   "quotesDue": "2026-12-18",
   "tenderClose": "2026-12-21",
   "packages": [
    {
     "id": "WQ-DEMO-0001-PAINT",
     "trade": "Painting",
     "tradeCode": "PAINT",
     "phase": 2,
     "statusLabel": "Waiting on you",
     "dueDate": "2026-12-16",
     "deliveredDate": "",
     "counts": {
      "invited": 5,
      "received": 2,
      "declined": 1,
      "chases": 7
     },
     "gates": [
      {
       "after": 0,
       "label": "Scope confirmed",
       "state": "pass"
      },
      {
       "after": 2,
       "label": "At least 3 quotes in",
       "state": "open",
       "detail": "2 of 5 received"
      },
      {
       "after": 3,
       "label": "Your review",
       "state": "open"
      }
     ],
     "openActions": [
      {
       "id": "UPD-0003",
       "type": "Question for you",
       "date": "2026-12-09",
       "message": "Two painters want to know if after-hours work is needed for the occupied areas on Level 3. Can you confirm?",
       "via": "",
       "canApprove": false,
       "canAttach": true
      },
      {
       "id": "UPD-0007",
       "type": "Subbie question",
       "date": "2026-12-11",
       "message": "A painter asked: are the existing ceilings in the breakout area being repainted, or only new plasterboard?",
       "via": "by email",
       "canApprove": false,
       "canAttach": true
      }
     ],
     "scope": {
      "link": "",
      "fields": [
       {
        "key": "Scope sheets / spec refs",
        "label": "Drawings and specs",
        "value": "A100 GA plan, A300 RCP, A510-A512 elevations, finishes schedule FS-01 rev B",
        "isDate": false,
        "pending": null
       },
       {
        "key": "Supply / install responsibility",
        "label": "Who supplies and installs",
        "value": "Paint: builder supply and install. Dulux nominated.",
        "isDate": false,
        "pending": null
       },
       {
        "key": "Clarifications / exclusions",
        "label": "Inclusions, exclusions and clarifications",
        "value": "Includes walls, ceilings, doors and frames. Excludes wall coverings (tenant), feature joinery.",
        "isDate": false,
        "pending": null
       },
       {
        "key": "Doc revisions issued",
        "label": "Document revisions",
        "value": "Arch rev B 24/11/26",
        "isDate": false,
        "pending": null
       },
       {
        "key": "RFQ due date",
        "label": "Subbie quotes due",
        "value": "2026-12-16",
        "isDate": true,
        "pending": null
       }
      ],
      "locked": false
     },
     "timeline": [
      {
       "at": "2026-12-11",
       "kind": "update",
       "type": "Subbie question",
       "text": "A painter asked: are the existing ceilings in the breakout area being repainted, or only new plasterboard?",
       "by": "WeQuote",
       "files": []
      },
      {
       "at": "2026-12-09",
       "kind": "update",
       "type": "Question for you",
       "text": "Two painters want to know if after-hours work is needed for the occupied areas on Level 3. Can you confirm?",
       "by": "WeQuote",
       "files": []
      },
      {
       "at": "2026-12-08",
       "kind": "call",
       "text": "Follow-up calls made (2)",
       "by": "WeQuote"
      },
      {
       "at": "2026-12-05",
       "kind": "quote",
       "text": "Quotes received (1)",
       "by": "WeQuote"
      },
      {
       "at": "2026-12-05",
       "kind": "chase",
       "text": "Follow-up emails sent (2)",
       "by": "WeQuote"
      },
      {
       "at": "2026-12-04",
       "kind": "quote",
       "text": "Quotes received (1)",
       "by": "WeQuote"
      },
      {
       "at": "2026-12-04",
       "kind": "update",
       "type": "Subbie question",
       "text": "A painter asked whether the feature wall in Boardroom 2 is a two-pack finish. We checked the finishes schedule (PT-04: low sheen acrylic) and answered.",
       "by": "WeQuote",
       "files": []
      },
      {
       "at": "2026-12-03",
       "kind": "chase",
       "text": "Follow-up emails sent (3)",
       "by": "WeQuote"
      },
      {
       "at": "2026-12-03",
       "kind": "declined",
       "text": "Subcontractors declined (1)",
       "by": "WeQuote"
      },
      {
       "at": "2026-12-01",
       "kind": "rfq",
       "text": "Quote requests sent (5)",
       "by": "WeQuote"
      },
      {
       "at": "2026-11-28",
       "kind": "update",
       "type": "Docs received",
       "text": "Drawings rev B received. Painting scope: walls, ceilings, doors and frames.",
       "by": "WeQuote",
       "files": []
      }
     ],
     "feedback": []
    },
    {
     "id": "WQ-DEMO-0001-PLAST",
     "trade": "Plasterboard walls & ceilings",
     "tradeCode": "PLAST",
     "phase": 0,
     "statusLabel": "Waiting on you",
     "dueDate": "2026-12-17",
     "deliveredDate": "",
     "counts": {
      "invited": 0,
      "received": 0,
      "declined": 0,
      "chases": 0
     },
     "gates": [
      {
       "after": 0,
       "label": "Scope confirmed",
       "state": "wait"
      },
      {
       "after": 2,
       "label": "At least 3 quotes in",
       "state": "open",
       "detail": "0 of 3 received"
      },
      {
       "after": 3,
       "label": "Your review",
       "state": "open"
      }
     ],
     "openActions": [
      {
       "id": "UPD-0004",
       "type": "Scope for approval",
       "date": "2026-12-10",
       "message": "Plasterboard scope draft: partitions P1-P4, ceilings C1-C2, bulkheads. Excludes demising walls (landlord). OK to send to subcontractors?",
       "via": "",
       "canApprove": true,
       "canAttach": true
      }
     ],
     "scope": {
      "link": "",
      "fields": [
       {
        "key": "Scope sheets / spec refs",
        "label": "Drawings and specs",
        "value": "A100, A200-A202 wall types, A300 RCP",
        "isDate": false,
        "pending": null
       },
       {
        "key": "Supply / install responsibility",
        "label": "Who supplies and installs",
        "value": "Partitions, ceilings and bulkheads: builder supply and install. Demising walls: landlord.",
        "isDate": false,
        "pending": null
       },
       {
        "key": "Clarifications / exclusions",
        "label": "Inclusions, exclusions and clarifications",
        "value": "Include FRL and acoustic sealant, access panels. Exclude demising walls.",
        "isDate": false,
        "pending": null
       },
       {
        "key": "Doc revisions issued",
        "label": "Document revisions",
        "value": "Arch rev B 24/11/26",
        "isDate": false,
        "pending": null
       },
       {
        "key": "RFQ due date",
        "label": "Subbie quotes due",
        "value": "2026-12-17",
        "isDate": true,
        "pending": null
       }
      ],
      "locked": false
     },
     "timeline": [
      {
       "at": "2026-12-10",
       "kind": "update",
       "type": "Scope for approval",
       "text": "Plasterboard scope draft: partitions P1-P4, ceilings C1-C2, bulkheads. Excludes demising walls (landlord). OK to send to subcontractors?",
       "by": "WeQuote",
       "files": []
      }
     ],
     "feedback": []
    },
    {
     "id": "WQ-DEMO-0001-FLOOR",
     "trade": "Floor coverings",
     "tradeCode": "FLOOR",
     "phase": 3,
     "statusLabel": "Comparing quotes",
     "dueDate": "2026-12-14",
     "deliveredDate": "",
     "counts": {
      "invited": 4,
      "received": 4,
      "declined": 0,
      "chases": 0
     },
     "gates": [
      {
       "after": 0,
       "label": "Scope confirmed",
       "state": "pass"
      },
      {
       "after": 2,
       "label": "At least 3 quotes in",
       "state": "pass",
       "detail": "4 of 4 received"
      },
      {
       "after": 3,
       "label": "Your review",
       "state": "open"
      }
     ],
     "openActions": [],
     "scope": {
      "link": "",
      "fields": [
       {
        "key": "Scope sheets / spec refs",
        "label": "Drawings and specs",
        "value": "",
        "isDate": false,
        "pending": null
       },
       {
        "key": "Supply / install responsibility",
        "label": "Who supplies and installs",
        "value": "",
        "isDate": false,
        "pending": null
       },
       {
        "key": "Clarifications / exclusions",
        "label": "Inclusions, exclusions and clarifications",
        "value": "",
        "isDate": false,
        "pending": null
       },
       {
        "key": "Doc revisions issued",
        "label": "Document revisions",
        "value": "",
        "isDate": false,
        "pending": null
       },
       {
        "key": "RFQ due date",
        "label": "Subbie quotes due",
        "value": "2026-12-14",
        "isDate": true,
        "pending": null
       }
      ],
      "locked": false
     },
     "timeline": [
      {
       "at": "2026-12-11",
       "kind": "update",
       "type": "Note",
       "text": "All 4 flooring quotes are in. We are lining up exclusions and allowances now.",
       "by": "WeQuote",
       "files": []
      },
      {
       "at": "2026-12-05",
       "kind": "quote",
       "text": "Quotes received (1)",
       "by": "WeQuote"
      },
      {
       "at": "2026-12-04",
       "kind": "quote",
       "text": "Quotes received (1)",
       "by": "WeQuote"
      },
      {
       "at": "2026-12-03",
       "kind": "quote",
       "text": "Quotes received (1)",
       "by": "WeQuote"
      },
      {
       "at": "2026-12-02",
       "kind": "quote",
       "text": "Quotes received (1)",
       "by": "WeQuote"
      },
      {
       "at": "2026-11-28",
       "kind": "rfq",
       "text": "Quote requests sent (4)",
       "by": "WeQuote"
      }
     ],
     "feedback": []
    }
   ],
   "waitingOnYou": 3
  },
  {
   "jobNo": "WQ-DEMO-0002",
   "project": "Medical centre refurbishment",
   "suburb": "Box Hill",
   "quotesDue": "2026-12-08",
   "tenderClose": "",
   "packages": [
    {
     "id": "WQ-DEMO-0002-TILE",
     "trade": "Wall & floor tiling",
     "tradeCode": "TILE",
     "phase": 4,
     "statusLabel": "Done",
     "dueDate": "",
     "deliveredDate": "2026-12-07",
     "counts": {
      "invited": 3,
      "received": 3,
      "declined": 0,
      "chases": 1
     },
     "gates": [
      {
       "after": 0,
       "label": "Scope confirmed",
       "state": "pass"
      },
      {
       "after": 2,
       "label": "At least 3 quotes in",
       "state": "pass",
       "detail": "3 of 3 received"
      },
      {
       "after": 3,
       "label": "Your review",
       "state": "pass"
      }
     ],
     "openActions": [],
     "scope": {
      "link": "",
      "fields": [
       {
        "key": "Scope sheets / spec refs",
        "label": "Drawings and specs",
        "value": "",
        "isDate": false,
        "pending": null
       },
       {
        "key": "Supply / install responsibility",
        "label": "Who supplies and installs",
        "value": "",
        "isDate": false,
        "pending": null
       },
       {
        "key": "Clarifications / exclusions",
        "label": "Inclusions, exclusions and clarifications",
        "value": "",
        "isDate": false,
        "pending": null
       },
       {
        "key": "Doc revisions issued",
        "label": "Document revisions",
        "value": "",
        "isDate": false,
        "pending": null
       },
       {
        "key": "RFQ due date",
        "label": "Subbie quotes due",
        "value": "",
        "isDate": true,
        "pending": null
       }
      ],
      "locked": true
     },
     "timeline": [
      {
       "at": "2026-12-07",
       "kind": "done",
       "text": "Compared quotes delivered",
       "by": "WeQuote"
      },
      {
       "at": "2026-11-27",
       "kind": "quote",
       "text": "Quotes received (1)",
       "by": "WeQuote"
      },
      {
       "at": "2026-11-26",
       "kind": "quote",
       "text": "Quotes received (1)",
       "by": "WeQuote"
      },
      {
       "at": "2026-11-25",
       "kind": "quote",
       "text": "Quotes received (1)",
       "by": "WeQuote"
      },
      {
       "at": "2026-11-24",
       "kind": "chase",
       "text": "Follow-up emails sent (1)",
       "by": "WeQuote"
      },
      {
       "at": "2026-11-20",
       "kind": "rfq",
       "text": "Quote requests sent (3)",
       "by": "WeQuote"
      }
     ],
     "feedback": []
    }
   ],
   "waitingOnYou": 0
  }
 ],
 "generated": "2026-12-12T04:08:01.321Z"
};
