@effect-ui-page-state @REQ-QD-037
Feature: A page's state is adopted whole or not at all

  A server renders a page and hands its state to the browser as text. The browser reads
  that text once, and what it makes of it is one of two things: the whole state, adopted,
  or nothing of it, and a fresh render in its place.

  There is no third reading in which the entries that look right are kept and the one
  that does not is dropped. A payload with one entry for another subject is a payload
  that reached the wrong browser, and everything in it is as suspect as that entry is.
  The reading says why it refused and how many decision entries went with the payload.

  Background:
    Given a server render of a page with two gates for "alice"

  Scenario: A server render's state is adopted
    When the page reads the state as the server wrote it
    Then the state is adopted whole

  Scenario: One entry for another subject refuses the whole payload
    Given a server render of the same page for "bob"
    When the page reads the state with one of bob's entries added
    Then the page renders fresh, refusing "ForeignSubject"
    And 3 decision entries are discarded

  Scenario: A static payload is refused and its entries discarded
    When the page reads the state marked static
    Then the page renders fresh, refusing "Static"
    And 2 decision entries are discarded

  Scenario: A decision that failed is never adopted
    When the page reads the state with one decision recorded as a failure
    Then the page renders fresh, refusing "Failure"
    And 2 decision entries are discarded

  Scenario: A payload nested too deeply is refused before it is read
    When the page reads a payload nested 50000 levels deep
    Then the page renders fresh, refusing "TooDeep"
    And 0 decision entries are discarded

  Scenario: Text that is not JSON is refused
    When the page reads the text "{"
    Then the page renders fresh, refusing "NotJson"
    And 0 decision entries are discarded

  Scenario: Every page-state refusal is counted as a hydration drop the dock reads
    Given a server render of the same page for "bob"
    And the dock's hydration activity is read
    When the page reads the state as the server wrote it, then one state for each of the six refusals
    Then the dock's hydration activity shows 6 more dropped
    And "MalformedPayload" rose by 2
    And "PayloadTooDeep" rose by 1
    And "PayloadSubjectMismatch" rose by 1
    And "StaticPayload" rose by 1
    And "PayloadWithFailure" rose by 1
    And the dock's hydration activity shows 2 more seeded
