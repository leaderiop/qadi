@effect-ui-subject-switch @REQ-QD-035
Feature: A switch of subject never shows the previous subject's allow

  A page that gates on a decision is shown to one subject and then to another. The
  decision it held was made for the first, so it must never be what the second one
  sees: not for a moment while the second answer is on its way, and not as a stale
  value kept because it happened to be there.

  A page does not know who is asking until it is told. Until then it shows nothing
  allowed and asks nothing, because a question with no one behind it has no answer.

  Background:
    Given a catalog where "alice" may read a document and "bob" may not
    And a page holding a gate for reading the document

  Scenario: The page shows alice's allow, then after the switch never shows it for bob
    Given the page is shown to "alice"
    When the decision is answered
    Then the page shows the allow for "alice"
    When the page switches to "bob"
    Then the page shows "pending"
    When the decision is answered
    Then no frame after the switch shows an allow
    And the page shows "denied"

  Scenario: A subject not yet known shows nothing allowed and asks nothing
    Given the page is shown before any subject is known
    When the decision is answered
    Then the page shows "pending"
    And the page shows nothing allowed
    And no decision has been asked
