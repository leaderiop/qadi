@effect-ui-canary @REQ-QD-038
Feature: Nothing secret reaches page state, the log or history

  A page that gates on decisions is built from a subject's attributes and a policy's
  label, and both can be secrets. A server hands its page state to the browser as text, a
  host keeps a log of every message and a router keeps the state of every entry of its
  history, and none of those is a place for a secret to be.

  The scenarios plant one secret as a subject's attribute and as a policy's label, then
  search every one of those places for it as text. A search that finds nothing proves
  something only beside a control that the thing searched is there, so each scenario says
  what it found to search. Disclosing a trace is a development tool: asked for, and only
  by a server, it is the one way the label reaches page state.

  Background:
    Given a secret
    And "carol" holds it as her clearance
    And "dave" is an admin
    And a page of two gates, one of them over a policy labelled with the secret

  Scenario: By default the secret is in no page state, node or log of a server render
    When the server renders the page for "carol"
    Then the page state carries the 2 decisions the gates asked
    And the secret is in none of the page state, the rendered nodes or the log

  Scenario: A client that signs in, switches subject and navigates keeps the secret out of the log, history and every result
    When the client signs in as "carol", switches to "dave", goes away and comes back
    Then the log shows the subject redacted
    And the secret is in no log entry, no history entry and no decision result

  Scenario: Asked to disclose, the server's page state carries the trace
    When the server renders the page for "carol" with disclose on
    Then the secret is in the page state
